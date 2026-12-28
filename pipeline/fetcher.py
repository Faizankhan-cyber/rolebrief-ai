import calendar
import logging
import os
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
_SHOW_HN_PREFIX_RE = re.compile(r"^show\s+hn\s*:\s*", re.IGNORECASE)
_GITHUB_REPO_RE = re.compile(
    r"https?://(?:www\.)?github\.com/([A-Za-z0-9_.-]+)/([A-Za-z0-9_.-]+)"
)
_GITHUB_NON_REPO_OWNERS = frozenset(
    {
        "about",
        "account",
        "collections",
        "contact",
        "enterprise",
        "events",
        "explore",
        "features",
        "issues",
        "login",
        "marketplace",
        "new",
        "notifications",
        "orgs",
        "pricing",
        "pulls",
        "search",
        "security",
        "settings",
        "signup",
        "site",
        "sponsors",
        "topics",
        "trending",
    }
)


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


def extract_github_repo_url(*candidates: str | None) -> str | None:
    """Extract a canonical https://github.com/<owner>/<repo> URL if present."""
    for text in candidates:
        if not text:
            continue
        for match in _GITHUB_REPO_RE.finditer(text):
            owner = match.group(1)
            repo = match.group(2).rstrip(".,);:")
            if repo.endswith(".git"):
                repo = repo[:-4]
            if not owner or not repo:
                continue
            if owner.lower() in _GITHUB_NON_REPO_OWNERS:
                continue
            return f"https://github.com/{owner}/{repo}"
    return None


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

    raw_html_summary = entry.get("summary") or entry.get("description") or ""
    raw_summary = _extract_summary(entry)
    repo_url = extract_github_repo_url(link, raw_html_summary, raw_summary)

    return RawArticle(
        title=title,
        source_name=source.name,
        source_url=link,
        published_at=parse_entry_date(entry),
        raw_summary=raw_summary,
        category=source.category,
        repo_url=repo_url,
        stream_hint=source.stream_hint,
    )


def _parse_hn_timestamp(hit: dict[str, Any]) -> datetime:
    epoch = hit.get("created_at_i")
    if isinstance(epoch, (int, float)):
        try:
            return datetime.fromtimestamp(epoch, tz=timezone.utc)
        except (TypeError, ValueError, OverflowError, OSError):
            pass

    created_at = hit.get("created_at")
    if isinstance(created_at, str) and created_at.strip():
        try:
            parsed = datetime.fromisoformat(created_at.strip().replace("Z", "+00:00"))
            return parsed.astimezone(timezone.utc) if parsed.tzinfo else parsed.replace(tzinfo=timezone.utc)
        except ValueError:
            pass

    return datetime.now(timezone.utc)


def normalize_hn_hit(hit: dict[str, Any], source: FeedSource) -> RawArticle | None:
    """Convert an Algolia Show HN hit object into a RawArticle."""
    raw_title = strip_html(str(hit.get("title") or ""), max_length=300)
    title = _SHOW_HN_PREFIX_RE.sub("", raw_title).strip()
    object_id = str(hit.get("objectID") or "").strip()
    if not title or not object_id:
        return None

    points = hit.get("points")
    points_int = points if isinstance(points, int) else None
    if source.min_points > 0 and (points_int is None or points_int < source.min_points):
        return None

    hn_discussion_url = f"https://news.ycombinator.com/item?id={object_id}"
    raw_tool_url = (hit.get("url") or "").strip()
    tool_url = raw_tool_url if raw_tool_url.startswith(("http://", "https://")) else None

    story_text = strip_html(str(hit.get("story_text") or ""))
    num_comments = hit.get("num_comments")
    meta_parts: list[str] = []
    if points_int is not None:
        meta_parts.append(f"{points_int} points")
    if isinstance(num_comments, int):
        meta_parts.append(f"{num_comments} comments")

    if story_text and meta_parts:
        raw_summary = f"{story_text} ({', '.join(meta_parts)})"
    elif story_text:
        raw_summary = story_text
    elif meta_parts:
        raw_summary = f"Show HN launch ({', '.join(meta_parts)})"
    else:
        raw_summary = ""

    repo_url = extract_github_repo_url(tool_url, str(hit.get("story_text") or ""))

    return RawArticle(
        title=title,
        source_name=source.name,
        source_url=hn_discussion_url,
        published_at=_parse_hn_timestamp(hit),
        raw_summary=raw_summary[:MAX_SUMMARY_LENGTH],
        category=source.category,
        tool_url=tool_url,
        repo_url=repo_url,
        stream_hint=source.stream_hint,
        points_or_stars=points_int,
    )


def _parse_iso_timestamp(*candidates: object) -> datetime:
    for raw in candidates:
        if isinstance(raw, str) and raw.strip():
            try:
                parsed = datetime.fromisoformat(raw.strip().replace("Z", "+00:00"))
                return (
                    parsed.astimezone(timezone.utc)
                    if parsed.tzinfo
                    else parsed.replace(tzinfo=timezone.utc)
                )
            except ValueError:
                continue
    return datetime.now(timezone.utc)


def normalize_github_repo(item: dict[str, Any], source: FeedSource) -> RawArticle | None:
    """Convert a GitHub Repositories Search API item into a RawArticle."""
    if item.get("archived") is True:
        return None

    full_name = str(item.get("full_name") or item.get("name") or "").strip()
    html_url = str(item.get("html_url") or "").strip()
    if not full_name or not html_url.startswith(("http://", "https://")):
        return None

    stars = item.get("stargazers_count")
    stars_int = stars if isinstance(stars, int) else 0
    if source.min_points > 0 and stars_int < source.min_points:
        return None

    raw_homepage = str(item.get("homepage") or "").strip()
    tool_url = (
        raw_homepage
        if raw_homepage.startswith(("http://", "https://"))
        else html_url
    )

    description = strip_html(str(item.get("description") or ""), max_length=350)
    language = str(item.get("language") or "").strip()
    raw_topics = item.get("topics")
    topics = (
        [str(t).strip() for t in raw_topics if isinstance(t, str) and t.strip()][:5]
        if isinstance(raw_topics, list)
        else []
    )

    meta_parts = [f"{stars_int} stars"]
    if language:
        meta_parts.append(language)
    if topics:
        meta_parts.append(f"topics: {', '.join(topics)}")

    meta_str = ", ".join(meta_parts)
    raw_summary = f"{description} ({meta_str})" if description else f"GitHub repository ({meta_str})"

    published_at = _parse_iso_timestamp(
        item.get("pushed_at"),
        item.get("updated_at"),
        item.get("created_at"),
    )

    return RawArticle(
        title=full_name,
        source_name=source.name,
        source_url=html_url,
        published_at=published_at,
        raw_summary=raw_summary[:MAX_SUMMARY_LENGTH],
        category=source.category,
        tool_url=tool_url,
        repo_url=html_url,
        stream_hint=source.stream_hint,
        points_or_stars=stars_int,
    )


def fetch_github_search_feed(
    source: FeedSource, client: httpx.Client
) -> list[RawArticle]:
    """Fetch AI tool repositories from the GitHub Repositories Search API."""
    headers: dict[str, str] = {"Accept": "application/vnd.github+json"}
    token = os.environ.get("GITHUB_TOKEN", "").strip()
    if token:
        headers["Authorization"] = f"Bearer {token}"

    try:
        response = client.get(source.url, headers=headers)
        response.raise_for_status()
        payload = response.json()
    except httpx.TimeoutException:
        logger.warning(
            "Timed out fetching GitHub search feed '%s' (%s)",
            source.name,
            source.url,
        )
        return []
    except httpx.HTTPError as exc:
        logger.warning(
            "HTTP error fetching GitHub search feed '%s' (%s): %s",
            source.name,
            source.url,
            exc,
        )
        return []
    except ValueError as exc:
        logger.warning(
            "Invalid JSON from GitHub search feed '%s' (%s): %s",
            source.name,
            source.url,
            exc,
        )
        return []

    items = payload.get("items") if isinstance(payload, dict) else None
    if not isinstance(items, list):
        logger.warning("Unexpected GitHub search payload for '%s'", source.name)
        return []

    articles: list[RawArticle] = []
    for item in items:
        if not isinstance(item, dict):
            continue
        article = normalize_github_repo(item, source)
        if article is not None:
            articles.append(article)

    logger.info("Fetched %d GitHub repos from '%s'", len(articles), source.name)
    return articles


def fetch_hn_show_feed(source: FeedSource, client: httpx.Client) -> list[RawArticle]:
    """Fetch Show HN launch items from the Algolia HN Search JSON API."""
    try:
        response = client.get(source.url)
        response.raise_for_status()
        payload = response.json()
    except httpx.TimeoutException:
        logger.warning("Timed out fetching Show HN feed '%s' (%s)", source.name, source.url)
        return []
    except httpx.HTTPError as exc:
        logger.warning("HTTP error fetching Show HN feed '%s' (%s): %s", source.name, source.url, exc)
        return []
    except ValueError as exc:
        logger.warning("Invalid JSON from Show HN feed '%s' (%s): %s", source.name, source.url, exc)
        return []

    hits = payload.get("hits") if isinstance(payload, dict) else None
    if not isinstance(hits, list):
        logger.warning("Unexpected Show HN payload for '%s'", source.name)
        return []

    articles: list[RawArticle] = []
    for hit in hits:
        if not isinstance(hit, dict):
            continue
        article = normalize_hn_hit(hit, source)
        if article is not None:
            articles.append(article)

    logger.info("Fetched %d Show HN items from '%s'", len(articles), source.name)
    return articles


def fetch_feed(source: FeedSource, client: httpx.Client) -> list[RawArticle]:
    """Fetch and normalize a single feed (RSS/Atom, Show HN, or GitHub Search). Never raises."""
    if source.source_type == "hn_show":
        return fetch_hn_show_feed(source, client)
    if source.source_type == "github_search":
        return fetch_github_search_feed(source, client)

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
