from dataclasses import replace
from datetime import datetime, timedelta, timezone
import re
from urllib.parse import parse_qsl, urlencode, urlsplit, urlunsplit

from pipeline.models import RawArticle

TRACKING_PARAMS = frozenset({"fbclid", "gclid", "ref", "source", "mc_cid", "mc_eid"})
TRACKING_PREFIXES = ("utm_",)

ALWAYS_RELEVANT_SOURCES = frozenset(
    {
        "openai news",
        "openai releases",
        "google ai blog",
        "google ai releases",
        "hugging face blog",
        "r/localllama",
    }
)

_RELEVANCE_KEYWORD_RE = re.compile(
    r"\b("
    r"ai|llm|llms|gpt|chatgpt|claude|anthropic|gemini|openai|llama|qwen|mistral|deepseek|"
    r"ollama|vllm|agent|agents|agentic|mcp|rag|vector|pgvector|embedding|embeddings|"
    r"inference|transformer|diffusion|multimodal|whisper|neural|copilot|prompt|prompts|"
    r"eval|evals|benchmark|benchmarks|fine-?tun\w*|quantiz\w*|token|tokens|model|models|"
    r"langgraph|langchain|sdk|cli|api|ide|devtool|devtools|codebase|compiler|debugger|"
    r"kubernetes|k8s|terraform|devops|serverless|gpu|cuda|sandbox|siem|prompt\s+injection|"
    r"cybersecurity|automation|workflow|workflows|assistant"
    r")\b",
    re.IGNORECASE,
)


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


def is_relevant_candidate(article: RawArticle) -> bool:
    """Fast pre-LLM heuristic to keep AI/developer tool launches and drop obvious noise."""
    if article.source_name.strip().lower() in ALWAYS_RELEVANT_SOURCES:
        return True

    haystack = f"{article.title} {article.raw_summary}"
    return bool(_RELEVANCE_KEYWORD_RE.search(haystack))


def filter_relevant_candidates(articles: list[RawArticle]) -> list[RawArticle]:
    """Drop obvious off-topic posts from general launch feeds before calling Gemini."""
    return [article for article in articles if is_relevant_candidate(article)]


_NON_ALNUM_RE = re.compile(r"[^a-z0-9]+")
_SHOW_HN_TITLE_RE = re.compile(r"^show\s+hn\s*:\s*", re.IGNORECASE)


def normalize_title_key(title: str) -> str:
    """Normalize a launch title for cross-source deduplication."""
    cleaned = _SHOW_HN_TITLE_RE.sub("", title.strip()).lower()
    return _NON_ALNUM_RE.sub(" ", cleaned).strip()


def _signal_rank(article: RawArticle) -> tuple[int, datetime]:
    """Return comparable signal score favoring higher points/stars, then recency."""
    points = article.points_or_stars if article.points_or_stars is not None else -1
    return (points, _as_utc(article.published_at))


def deduplicate_articles(
    articles: list[RawArticle],
    existing_urls: set[str] | None = None,
) -> list[RawArticle]:
    """Drop duplicates across canonical URLs and normalized titles, keeping the highest-signal item."""
    existing_canonical: set[str] = {
        canonicalize_url(url) for url in (existing_urls or set())
    }
    kept: list[RawArticle] = []
    key_to_index: dict[str, int] = {}

    for article in articles:
        canonical_source = canonicalize_url(article.source_url)
        canonical_tool = (
            canonicalize_url(article.tool_url) if article.tool_url else None
        )

        if canonical_source in existing_canonical or (
            canonical_tool is not None and canonical_tool in existing_canonical
        ):
            continue

        normalized_article = replace(
            article,
            source_url=canonical_source,
            tool_url=canonical_tool,
        )

        keys: list[str] = [f"url:{canonical_source}"]
        if canonical_tool and canonical_tool != canonical_source:
            keys.append(f"url:{canonical_tool}")

        title_key = normalize_title_key(article.title)
        if len(title_key) >= 4:
            keys.append(f"title:{title_key}")

        matched_index: int | None = None
        for key in keys:
            if key in key_to_index:
                matched_index = key_to_index[key]
                break

        if matched_index is None:
            new_index = len(kept)
            kept.append(normalized_article)
            for key in keys:
                key_to_index[key] = new_index
        else:
            incumbent = kept[matched_index]
            if _signal_rank(normalized_article) > _signal_rank(incumbent):
                kept[matched_index] = normalized_article
            for key in keys:
                key_to_index.setdefault(key, matched_index)

    return kept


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
    enable_relevance_filter: bool = False,
) -> list[RawArticle]:
    """Sort newest-first, then filter by age, optional relevance, deduplicate, and cap per source."""
    ordered = sorted(articles, key=lambda a: _as_utc(a.published_at), reverse=True)
    recent = filter_recent(ordered, max_age_hours=max_age_hours, now=now)
    candidates = (
        filter_relevant_candidates(recent) if enable_relevance_filter else recent
    )
    unique = deduplicate_articles(candidates, existing_urls=existing_urls)
    return cap_per_source(unique, max_per_source=max_per_source)
