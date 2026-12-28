import argparse
from datetime import timezone
import json
import logging
from pathlib import Path
import sys

from dotenv import load_dotenv
import httpx

from pipeline.fetcher import fetch_all_feeds
from pipeline.filters import apply_filters
from pipeline.health import recheck_existing_records, verify_briefings_health
from pipeline.models import CuratedBriefing, RawArticle, load_sources
from pipeline.storage import SupabaseStorage, briefing_to_row
from pipeline.summarizer import summarize_articles

logger = logging.getLogger("pipeline.main")

PACKAGE_DIR = Path(__file__).resolve().parent
REPO_ROOT = PACKAGE_DIR.parent
DEFAULT_SOURCES_PATH = PACKAGE_DIR / "sources.json"
SUMMARY_PREVIEW_LENGTH = 140


def load_environment() -> None:
    """Load local .env.local and .env without overriding existing environment variables."""
    load_dotenv(REPO_ROOT / ".env.local", override=False)
    load_dotenv(REPO_ROOT / ".env", override=False)


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        prog="python -m pipeline.main",
        description="RoleBrief v2 AI tool launch pipeline: fetch, filter, gatekeep, verify health, and store launches.",
    )
    parser.add_argument(
        "--sources",
        type=Path,
        default=DEFAULT_SOURCES_PATH,
        help="Path to the feed sources JSON file (default: pipeline/sources.json).",
    )
    parser.add_argument(
        "--max-age-hours",
        type=int,
        default=48,
        help="Only keep candidates published within this many hours (default: 48).",
    )
    parser.add_argument(
        "--max-per-source",
        type=int,
        default=5,
        help="Maximum candidates to keep per source (default: 5).",
    )
    parser.add_argument(
        "--limit",
        type=int,
        default=None,
        help="Optional cap on how many new filtered candidates to process.",
    )
    parser.add_argument(
        "--delay-seconds",
        type=float,
        default=12.5,
        help="Seconds to pause between Gemini API calls (default: 12.5).",
    )
    parser.add_argument(
        "--timeout-seconds",
        type=float,
        default=45.0,
        help="Per-request timeout in seconds for Gemini API calls (default: 45.0).",
    )
    parser.add_argument(
        "--fallback-model",
        type=str,
        default=None,
        help="Optional fallback Gemini model used if the primary model fails retries.",
    )
    parser.add_argument(
        "--batch-size",
        type=int,
        default=5,
        help="Upsert curated tools to Supabase incrementally every N candidates (default: 5).",
    )
    parser.add_argument(
        "--no-relevance-filter",
        action="store_true",
        default=False,
        help="Disable the pre-LLM AI/tool keyword relevance filter.",
    )
    parser.add_argument(
        "--check-health",
        action="store_true",
        default=False,
        help="Run HTTP reachability checks on curated tool URLs before upserting.",
    )
    parser.add_argument(
        "--recheck-existing",
        action="store_true",
        default=False,
        help="Re-verify URL health and 90-day staleness for stored tools in public.updates.",
    )
    parser.add_argument(
        "--recheck-limit",
        type=int,
        default=25,
        help="Maximum stored tools to recheck when --recheck-existing is set (default: 25).",
    )
    parser.add_argument(
        "--dry-run",
        "--dry-run-fetch",
        dest="dry_run",
        action="store_true",
        default=False,
        help="Run fetchers and deduplication, printing candidates without calling Gemini or Supabase.",
    )
    parser.add_argument(
        "--json",
        action="store_true",
        default=False,
        help="Output results as formatted JSON instead of text.",
    )
    parser.add_argument(
        "-v",
        "--verbose",
        action="store_true",
        default=False,
        help="Enable DEBUG logging.",
    )
    return parser


def configure_logging(verbose: bool) -> None:
    logging.basicConfig(
        level=logging.DEBUG if verbose else logging.INFO,
        format="%(levelname)s | %(name)s | %(message)s",
        stream=sys.stderr,
        force=True,
    )
    if not verbose:
        logging.getLogger("httpx").setLevel(logging.WARNING)
        logging.getLogger("httpx2").setLevel(logging.WARNING)


def _truncate(text: str, limit: int) -> str:
    if len(text) <= limit:
        return text
    return text[: limit - 1].rstrip() + "…"


def article_to_dict(article: RawArticle) -> dict[str, object]:
    return {
        "title": article.title,
        "source_name": article.source_name,
        "source_url": article.source_url,
        "tool_url": article.tool_url,
        "repo_url": article.repo_url,
        "stream_hint": article.stream_hint,
        "points_or_stars": article.points_or_stars,
        "published_at": article.published_at.astimezone(timezone.utc).isoformat(),
        "raw_summary": article.raw_summary,
        "category": article.category,
    }


def format_text(articles: list[RawArticle]) -> str:
    if not articles:
        return "No articles matched the current filters."

    lines: list[str] = []
    for index, article in enumerate(articles, start=1):
        published = article.published_at.astimezone(timezone.utc).strftime(
            "%Y-%m-%d %H:%M UTC"
        )
        lines.append(f"{index}. [{article.source_name}] {article.title}")
        lines.append(f"   {published}")
        lines.append(f"   {article.tool_url or article.source_url}")
        if article.repo_url and article.repo_url != (article.tool_url or article.source_url):
            lines.append(f"   Repo: {article.repo_url}")
        if article.raw_summary:
            lines.append(f"   {_truncate(article.raw_summary, SUMMARY_PREVIEW_LENGTH)}")
        lines.append("")
    return "\n".join(lines).rstrip()


def format_briefings_text(briefings: list[CuratedBriefing]) -> str:
    if not briefings:
        return "No curated briefings were saved."

    lines: list[str] = []
    for index, briefing in enumerate(briefings, start=1):
        roles_str = ", ".join(briefing.roles)
        meta = f"{briefing.stream} | {briefing.pricing_tier} | {briefing.architecture_type}"
        lines.append(f"{index}. [{roles_str}] {briefing.title}")
        if briefing.tagline:
            lines.append(f"   {briefing.tagline}")
        lines.append(f"   {meta} | health={briefing.health_status}")
        lines.append(f"   {briefing.tool_url or briefing.source_url}")
        lines.append("")
    return "\n".join(lines).rstrip()


def _apply_limit(articles: list[RawArticle], limit: int | None) -> list[RawArticle]:
    if limit is None:
        return articles
    return articles[: max(0, limit)]


def _iter_chunks(articles: list[RawArticle], chunk_size: int) -> list[list[RawArticle]]:
    size = max(1, chunk_size)
    return [articles[i : i + size] for i in range(0, len(articles), size)]


def _recheck_stored_tools(storage: SupabaseStorage, limit: int) -> int:
    records = storage.get_records_for_health_check(limit=limit)
    if not records:
        return 0
    results = recheck_existing_records(records)
    updated = 0
    for record_id, health_status, checked_at in results:
        try:
            storage.update_health_status(record_id, health_status, checked_at)
            updated += 1
        except httpx.HTTPError as exc:
            logger.warning("Failed to update health for %s: %s", record_id, exc)
    logger.info("Rechecked health for %d stored tools", updated)
    return updated


def run_pipeline(
    *,
    sources_path: Path,
    max_age_hours: int,
    max_per_source: int,
    limit: int | None = None,
    delay_seconds: float = 12.5,
    timeout_seconds: float = 45.0,
    fallback_model: str | None = None,
    batch_size: int = 5,
    enable_relevance_filter: bool = True,
    check_health: bool = False,
    recheck_existing: bool = False,
    recheck_limit: int = 25,
    dry_run: bool = False,
    as_json: bool = False,
) -> int:
    try:
        sources = load_sources(sources_path)
    except FileNotFoundError:
        logger.error("Sources file not found: %s", sources_path)
        return 1
    except (ValueError, OSError) as exc:
        logger.error("Invalid sources file %s: %s", sources_path, exc)
        return 1

    enabled = [source for source in sources if source.enabled]
    logger.info("Loaded %d enabled sources (of %d total)", len(enabled), len(sources))

    raw_articles = fetch_all_feeds(sources)
    logger.info("Fetched %d raw articles", len(raw_articles))

    if dry_run:
        filtered = apply_filters(
            raw_articles,
            max_age_hours=max_age_hours,
            max_per_source=max_per_source,
            enable_relevance_filter=enable_relevance_filter,
        )
        filtered = _apply_limit(filtered, limit)
        logger.info("%d articles remained after filtering (dry-run)", len(filtered))

        if as_json:
            print(
                json.dumps(
                    [article_to_dict(a) for a in filtered],
                    indent=2,
                    ensure_ascii=False,
                )
            )
        else:
            print(format_text(filtered))

        logger.info("Dry run: skipping external AI and database services")
        return 0

    try:
        with SupabaseStorage.from_env() as storage:
            existing_urls = storage.get_existing_urls()
            logger.info(
                "Loaded %d existing URLs from public.updates",
                len(existing_urls),
            )

            filtered = apply_filters(
                raw_articles,
                max_age_hours=max_age_hours,
                max_per_source=max_per_source,
                existing_urls=existing_urls,
                enable_relevance_filter=enable_relevance_filter,
            )
            filtered = _apply_limit(filtered, limit)

            if not filtered:
                if recheck_existing:
                    _recheck_stored_tools(storage, recheck_limit)
                logger.info("No new articles to summarize.")
                if as_json:
                    print("[]")
                else:
                    print("No new articles to summarize.")
                return 0

            chunks = _iter_chunks(filtered, batch_size)
            logger.info(
                "Analyzing %d new candidates in %d batch(es) with Gemini (delay=%.1fs, timeout=%.0fs)",
                len(filtered),
                len(chunks),
                delay_seconds,
                timeout_seconds,
            )

            all_briefings: list[CuratedBriefing] = []
            total_upserted = 0

            for chunk_index, chunk in enumerate(chunks, start=1):
                summarize_kwargs: dict[str, object] = {
                    "delay_seconds": delay_seconds,
                }
                if timeout_seconds != 45.0:
                    summarize_kwargs["timeout_seconds"] = timeout_seconds
                if fallback_model is not None:
                    summarize_kwargs["fallback_model"] = fallback_model

                chunk_briefings = summarize_articles(chunk, **summarize_kwargs)  # type: ignore[arg-type]

                if check_health and chunk_briefings:
                    logger.info(
                        "Checking URL reachability for %d curated tools (batch %d/%d)",
                        len(chunk_briefings),
                        chunk_index,
                        len(chunks),
                    )
                    chunk_briefings = verify_briefings_health(chunk_briefings)

                if chunk_briefings:
                    total_upserted += storage.upsert_briefings(chunk_briefings)
                    all_briefings.extend(chunk_briefings)

            if recheck_existing:
                _recheck_stored_tools(storage, recheck_limit)

            logger.info(
                "Pipeline summary: fetched=%d, new_after_filter=%d, curated=%d, upserted=%d",
                len(raw_articles),
                len(filtered),
                len(all_briefings),
                total_upserted,
            )

            if as_json:
                print(
                    json.dumps(
                        [briefing_to_row(b) for b in all_briefings],
                        indent=2,
                        ensure_ascii=False,
                    )
                )
            else:
                print(format_briefings_text(all_briefings))

            return 0
    except ValueError as exc:
        logger.error("Configuration error: %s", exc)
        return 1
    except httpx.HTTPError as exc:
        logger.error("Supabase HTTP error: %s", exc)
        return 1


def main(argv: list[str] | None = None) -> int:
    load_environment()
    args = build_parser().parse_args(argv)
    configure_logging(args.verbose)

    return run_pipeline(
        sources_path=args.sources,
        max_age_hours=args.max_age_hours,
        max_per_source=args.max_per_source,
        limit=args.limit,
        delay_seconds=args.delay_seconds,
        timeout_seconds=args.timeout_seconds,
        fallback_model=args.fallback_model,
        batch_size=args.batch_size,
        enable_relevance_filter=not args.no_relevance_filter,
        check_health=args.check_health,
        recheck_existing=args.recheck_existing,
        recheck_limit=args.recheck_limit,
        dry_run=args.dry_run,
        as_json=args.json,
    )


if __name__ == "__main__":
    raise SystemExit(main())
