import argparse
import json
import logging
import sys
from datetime import timezone
from pathlib import Path

from pipeline.fetcher import fetch_all_feeds
from pipeline.filters import apply_filters
from pipeline.models import RawArticle, load_sources

logger = logging.getLogger("pipeline.main")

DEFAULT_SOURCES_PATH = Path(__file__).resolve().parent / "sources.json"
SUMMARY_PREVIEW_LENGTH = 140


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        prog="python -m pipeline.main",
        description="RoleBrief news ingestion pipeline: fetch, clean, and filter RSS/Atom feeds.",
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
        "--dry-run",
        action="store_true",
        default=False,
        help="Print filtered articles without calling external AI/DB services.",
    )
    parser.add_argument(
        "--json",
        action="store_true",
        default=False,
        help="Output filtered articles as formatted JSON instead of text.",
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
        # httpx logs every request at INFO; keep normal runs readable.
        logging.getLogger("httpx").setLevel(logging.WARNING)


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


def run_pipeline(
    *,
    sources_path: Path,
    max_age_hours: int,
    max_per_source: int,
    dry_run: bool,
    as_json: bool,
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

    filtered = apply_filters(
        raw_articles,
        max_age_hours=max_age_hours,
        max_per_source=max_per_source,
    )
    logger.info("%d articles remained after filtering", len(filtered))

    if as_json:
        print(json.dumps([article_to_dict(a) for a in filtered], indent=2, ensure_ascii=False))
    else:
        print(format_text(filtered))

    if dry_run:
        logger.info("Dry run: skipping external AI and database services")
    else:
        logger.info(
            "AI summarization and Supabase upsert are not wired yet (coming in Day 4); "
            "printed %d filtered articles only",
            len(filtered),
        )

    return 0


def main(argv: list[str] | None = None) -> int:
    args = build_parser().parse_args(argv)
    configure_logging(args.verbose)

    return run_pipeline(
        sources_path=args.sources,
        max_age_hours=args.max_age_hours,
        max_per_source=args.max_per_source,
        dry_run=args.dry_run,
        as_json=args.json,
    )


if __name__ == "__main__":
    raise SystemExit(main())
