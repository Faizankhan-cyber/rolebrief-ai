from dataclasses import replace
from datetime import datetime, timedelta, timezone
from urllib.parse import parse_qsl, urlencode, urlsplit, urlunsplit

from pipeline.models import RawArticle

TRACKING_PARAMS = frozenset({"fbclid", "gclid", "ref", "source", "mc_cid", "mc_eid"})
TRACKING_PREFIXES = ("utm_",)


def _is_tracking_param(key: str) -> bool:
    lowered = key.lower()
    return lowered in TRACKING_PARAMS or lowered.startswith(TRACKING_PREFIXES)


def canonicalize_url(url: str) -> str:
    """Return a stable canonical form of a URL for deduplication and storage."""
    parts = urlsplit(url.strip())

    scheme = parts.scheme.lower()
    netloc = parts.netloc.lower()

    path = parts.path
    if len(path) > 1:
        path = path.rstrip("/") or "/"

    query_pairs = [
        (key, value)
        for key, value in parse_qsl(parts.query, keep_blank_values=True)
        if not _is_tracking_param(key)
    ]
    query = urlencode(sorted(query_pairs))

    return urlunsplit((scheme, netloc, path, query, ""))


def _as_utc(value: datetime) -> datetime:
    """Treat naive datetimes as UTC and normalize aware ones to UTC."""
    if value.tzinfo is None:
        return value.replace(tzinfo=timezone.utc)
    return value.astimezone(timezone.utc)


def filter_recent(
    articles: list[RawArticle],
    max_age_hours: int = 48,
    now: datetime | None = None,
) -> list[RawArticle]:
    """Keep only articles published within the last `max_age_hours`."""
    reference = _as_utc(now) if now is not None else datetime.now(timezone.utc)
    cutoff = reference - timedelta(hours=max_age_hours)
    return [a for a in articles if _as_utc(a.published_at) >= cutoff]


def deduplicate_articles(
    articles: list[RawArticle],
    existing_urls: set[str] | None = None,
) -> list[RawArticle]:
    """Drop duplicates (within the batch and vs. existing URLs) and canonicalize URLs."""
    seen: set[str] = {canonicalize_url(url) for url in (existing_urls or set())}
    unique: list[RawArticle] = []

    for article in articles:
        canonical = canonicalize_url(article.source_url)
        if canonical in seen:
            continue
        seen.add(canonical)
        unique.append(replace(article, source_url=canonical))

    return unique


def cap_per_source(
    articles: list[RawArticle],
    max_per_source: int = 5,
) -> list[RawArticle]:
    """Keep the newest `max_per_source` articles for each source."""
    ordered = sorted(articles, key=lambda a: _as_utc(a.published_at), reverse=True)
    counts: dict[str, int] = {}
    kept: list[RawArticle] = []

    for article in ordered:
        count = counts.get(article.source_name, 0)
        if count >= max_per_source:
            continue
        counts[article.source_name] = count + 1
        kept.append(article)

    return kept


def apply_filters(
    articles: list[RawArticle],
    *,
    max_age_hours: int = 48,
    max_per_source: int = 5,
    existing_urls: set[str] | None = None,
    now: datetime | None = None,
) -> list[RawArticle]:
    """Sort newest-first, then filter by age, deduplicate, and cap per source."""
    ordered = sorted(articles, key=lambda a: _as_utc(a.published_at), reverse=True)
    recent = filter_recent(ordered, max_age_hours=max_age_hours, now=now)
    unique = deduplicate_articles(recent, existing_urls=existing_urls)
    return cap_per_source(unique, max_per_source=max_per_source)
