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
        description="RoleBrief news ingestion pipeline: fetch, filter, summarize, and store briefings.",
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
        help="Only keep articles published within this many hours (default: 48).",
    )
    parser.add_argument(
        "--max-per-source",
        type=int,
        default=5,
        help="Maximum articles to keep per source (default: 5).",
    )
    parser.add_argument(
        "--limit",
        type=int,
        default=None,
        help="Optional cap on how many new filtered articles to process.",
    )
    parser.add_argument(
        "--delay-seconds",
        type=float,
        default=12.5,
        help="Seconds to pause between Gemini API calls (default: 12.5).",
    )
    parser.add_argument(
        "--dry-run",
        action="store_true",
        default=False,
        help="Print filtered articles without calling external AI/DB services.",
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


def article_to_dict(article: RawArticle) -> dict[str, str]:
    return {
        "title": article.title,
        "source_name": article.source_name,
        "source_url": article.source_url,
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
        lines.append(f"   {article.source_url}")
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
        lines.append(f"{index}. [{roles_str}] {briefing.title}")
        lines.append(f"   {briefing.source_url}")
        lines.append("")
    return "\n".join(lines).rstrip()


def _apply_limit(articles: list[RawArticle], limit: int | None) -> list[RawArticle]:
    if limit is None:
        return articles
    return articles[: max(0, limit)]


def run_pipeline(
    *,
    sources_path: Path,
    max_age_hours: int,
    max_per_source: int,
    limit: int | None = None,
    delay_seconds: float = 12.5,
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
            )
            filtered = _apply_limit(filtered, limit)

            if not filtered:
                logger.info("No new articles to summarize.")
                if as_json:
                    print("[]")
                else:
                    print("No new articles to summarize.")
                return 0

            logger.info(
                "Summarizing %d new articles with Gemini (delay=%.1fs)",
                len(filtered),
                delay_seconds,
            )
            briefings = summarize_articles(filtered, delay_seconds=delay_seconds)

            upserted = storage.upsert_briefings(briefings)
            logger.info(
                "Pipeline summary: fetched=%d, new_after_filter=%d, summarized=%d, upserted=%d",
                len(raw_articles),
                len(filtered),
                len(briefings),
                upserted,
            )

            if as_json:
                print(
                    json.dumps(
                        [briefing_to_row(b) for b in briefings],
                        indent=2,
                        ensure_ascii=False,
                    )
                )
            else:
                print(format_briefings_text(briefings))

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
        dry_run=args.dry_run,
        as_json=args.json,
    )


if __name__ == "__main__":
    raise SystemExit(main())
