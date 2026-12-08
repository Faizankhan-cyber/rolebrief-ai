import calendar
import logging
import re
from datetime import datetime, timezone
from html import unescape
from html.parser import HTMLParser
from typing import Any

import feedparser
import httpx

from pipeline.models import FeedSource, RawArticle

logger = logging.getLogger(__name__)

USER_AGENT = "RoleBriefBot/1.0"
REQUEST_TIMEOUT = 15.0
MAX_SUMMARY_LENGTH = 500

_WHITESPACE_RE = re.compile(r"\s+")


class _TextExtractor(HTMLParser):
    """Collects text nodes from HTML, ignoring script/style content."""

    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self._chunks: list[str] = []
        self._skip_depth = 0

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        if tag in ("script", "style"):
            self._skip_depth += 1
        elif tag in ("br", "p", "div", "li"):
            self._chunks.append(" ")

    def handle_endtag(self, tag: str) -> None:
        if tag in ("script", "style") and self._skip_depth > 0:
            self._skip_depth -= 1
        elif tag in ("p", "div", "li"):
            self._chunks.append(" ")

    def handle_data(self, data: str) -> None:
        if self._skip_depth == 0:
            self._chunks.append(data)

    def get_text(self) -> str:
        return "".join(self._chunks)


def strip_html(raw_html: str, max_length: int = MAX_SUMMARY_LENGTH) -> str:
    """Remove HTML tags, decode entities, collapse whitespace, and truncate."""
    if not raw_html:
        return ""

    extractor = _TextExtractor()
    try:
        extractor.feed(raw_html)
        extractor.close()
        text = extractor.get_text()
    except Exception:  # malformed markup; fall back to the raw string
        text = raw_html

    text = unescape(text)
    text = _WHITESPACE_RE.sub(" ", text).strip()

    if len(text) > max_length:
        text = text[: max_length - 1].rstrip() + "…"
    return text


def parse_entry_date(entry: Any) -> datetime:
    """Return a timezone-aware UTC datetime for a feed entry."""
    for field in ("published_parsed", "updated_parsed"):
        parsed = entry.get(field) if hasattr(entry, "get") else getattr(entry, field, None)
        if parsed:
            try:
                return datetime.fromtimestamp(calendar.timegm(parsed), tz=timezone.utc)
            except (TypeError, ValueError, OverflowError):
                continue
    return datetime.now(timezone.utc)


def _extract_summary(entry: Any) -> str:
    raw = entry.get("summary") or entry.get("description")
    if not raw:
        content = entry.get("content")
        if content:
            raw = content[0].get("value", "")
    return strip_html(raw or "")


def normalize_entry(entry: Any, source: FeedSource) -> RawArticle | None:
    """Convert a feedparser entry into a RawArticle, or None if unusable."""
    title = strip_html(entry.get("title") or "", max_length=300)
    link = (entry.get("link") or "").strip()

    if not title or not link.startswith(("http://", "https://")):
        return None

    return RawArticle(
        title=title,
        source_name=source.name,
        source_url=link,
        published_at=parse_entry_date(entry),
        raw_summary=_extract_summary(entry),
        category=source.category,
    )


def fetch_feed(source: FeedSource, client: httpx.Client) -> list[RawArticle]:
    """Fetch and normalize a single feed. Never raises for network/parse errors."""
    try:
        response = client.get(source.url)
        response.raise_for_status()
    except httpx.TimeoutException:
        logger.warning("Timed out fetching feed '%s' (%s)", source.name, source.url)
        return []
    except httpx.HTTPError as exc:
        logger.warning("HTTP error fetching feed '%s' (%s): %s", source.name, source.url, exc)
        return []

    parsed = feedparser.parse(response.content)

    if parsed.bozo and not parsed.entries:
        logger.warning(
            "Malformed feed '%s' (%s) with no entries: %s",
            source.name,
            source.url,
            parsed.get("bozo_exception"),
        )
        return []

    articles: list[RawArticle] = []
    for entry in parsed.entries:
        article = normalize_entry(entry, source)
        if article is not None:
            articles.append(article)

    logger.info("Fetched %d articles from '%s'", len(articles), source.name)
    return articles


def fetch_all_feeds(sources: list[FeedSource]) -> list[RawArticle]:
    """Fetch every enabled source with one shared HTTP client."""
    articles: list[RawArticle] = []

    with httpx.Client(
        follow_redirects=True,
        timeout=REQUEST_TIMEOUT,
        headers={"User-Agent": USER_AGENT},
    ) as client:
        for source in sources:
            if not source.enabled:
                continue
            try:
                articles.extend(fetch_feed(source, client))
            except Exception:
                logger.exception("Unexpected error processing feed '%s'", source.name)

    return articles
