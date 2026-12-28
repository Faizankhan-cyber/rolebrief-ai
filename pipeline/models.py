from dataclasses import dataclass
from datetime import datetime
import json
from pathlib import Path

SUPPORTED_ROLES: tuple[str, ...] = (
    "cloud-engineer",
    "security-analyst",
    "software-developer",
    "data-ai-engineer",
    "product-manager",
    "student",
)

PRICING_TIERS: tuple[str, ...] = (
    "free",
    "free_api",
    "freemium",
    "open_source",
    "paid",
    "unknown",
)

TOOL_CATEGORIES: tuple[str, ...] = (
    "coding",
    "design",
    "cloud_devops",
    "security",
    "data_ai",
    "productivity",
    "automation",
    "other",
)

LAUNCH_TYPES: tuple[str, ...] = (
    "new_tool",
    "major_release",
    "open_source_drop",
)

TOOL_STREAMS: tuple[str, ...] = (
    "dev_tools",
    "ai_agents",
    "study_productivity",
)

ARCHITECTURE_TYPES: tuple[str, ...] = (
    "native_model",
    "open_source",
    "api_wrapper",
    "unknown",
)

HEALTH_STATUSES: tuple[str, ...] = (
    "active",
    "stale_90d",
    "offline",
    "unknown",
)

SOURCE_TYPES: tuple[str, ...] = (
    "rss",
    "hn_show",
    "github_search",
)

_PRICING_TIER_SET = frozenset(PRICING_TIERS)
_TOOL_CATEGORY_SET = frozenset(TOOL_CATEGORIES)
_LAUNCH_TYPE_SET = frozenset(LAUNCH_TYPES)
_TOOL_STREAM_SET = frozenset(TOOL_STREAMS)
_ARCHITECTURE_TYPE_SET = frozenset(ARCHITECTURE_TYPES)
_HEALTH_STATUS_SET = frozenset(HEALTH_STATUSES)
_SOURCE_TYPE_SET = frozenset(SOURCE_TYPES)


def normalize_pricing_tier(value: str | None) -> str:
    if not isinstance(value, str):
        return "unknown"
    cleaned = value.strip().lower()
    return cleaned if cleaned in _PRICING_TIER_SET else "unknown"


def normalize_tool_category(value: str | None) -> str:
    if not isinstance(value, str):
        return "other"
    cleaned = value.strip().lower()
    return cleaned if cleaned in _TOOL_CATEGORY_SET else "other"


def normalize_launch_type(value: str | None) -> str:
    if not isinstance(value, str):
        return "new_tool"
    cleaned = value.strip().lower()
    return cleaned if cleaned in _LAUNCH_TYPE_SET else "new_tool"


def normalize_tool_stream(value: str | None) -> str:
    if not isinstance(value, str):
        return "dev_tools"
    cleaned = value.strip().lower()
    return cleaned if cleaned in _TOOL_STREAM_SET else "dev_tools"


def normalize_architecture_type(value: str | None) -> str:
    if not isinstance(value, str):
        return "unknown"
    cleaned = value.strip().lower()
    return cleaned if cleaned in _ARCHITECTURE_TYPE_SET else "unknown"


def normalize_health_status(value: str | None) -> str:
    if not isinstance(value, str):
        return "unknown"
    cleaned = value.strip().lower()
    return cleaned if cleaned in _HEALTH_STATUS_SET else "unknown"


def normalize_optional_url(value: str | None) -> str | None:
    if not isinstance(value, str):
        return None
    cleaned = value.strip()
    if cleaned.startswith(("http://", "https://")):
        return cleaned
    return None


@dataclass(frozen=True)
class FeedSource:
    """Configuration for a single RSS/Atom or API launch feed source."""

    name: str
    url: str
    category: str
    enabled: bool = True
    source_type: str = "rss"
    stream_hint: str | None = None
    min_points: int = 0


@dataclass(frozen=True)
class RawArticle:
    """Normalized raw launch candidate extracted from a feed or API source."""

    title: str
    source_name: str
    source_url: str
    published_at: datetime
    raw_summary: str
    category: str
    tool_url: str | None = None
    repo_url: str | None = None
    stream_hint: str | None = None
    points_or_stars: int | None = None


@dataclass(frozen=True)
class CuratedBriefing:
    """AI-curated, role-tagged v2 tool launch ready for storage in public.updates."""

    title: str
    source_name: str
    source_url: str
    published_at: datetime
    roles: list[str]
    summary: str
    why_it_matters: str
    action_item: str | None = None
    tool_url: str | None = None
    pricing_tier: str = "unknown"
    tool_category: str = "other"
    launch_type: str = "new_tool"
    tagline: str | None = None
    stream: str = "dev_tools"
    architecture_type: str = "unknown"
    underlying_model: str | None = None
    supports_byok: bool = False
    supports_local: bool = False
    health_status: str = "active"
    last_checked_at: datetime | None = None
    repo_url: str | None = None
    benchmark_prompt: str | None = None
    benchmark_output: str | None = None


def load_sources(path: str | Path) -> list[FeedSource]:
    """Load and validate feed sources from a JSON file."""
    source_path = Path(path)
    with source_path.open("r", encoding="utf-8") as handle:
        payload = json.load(handle)

    if not isinstance(payload, list):
        raise ValueError(f"Expected a JSON array of feed sources in {source_path}")

    sources: list[FeedSource] = []
    for index, item in enumerate(payload):
        if not isinstance(item, dict):
            raise ValueError(f"Feed source at index {index} must be a JSON object")

        name = item.get("name")
        url = item.get("url")
        category = item.get("category")
        enabled = item.get("enabled", True)
        source_type = item.get("source_type", "rss")
        stream_hint = item.get("stream_hint")
        min_points = item.get("min_points", 0)

        if not isinstance(name, str) or not name.strip():
            raise ValueError(f"Feed source at index {index} has invalid 'name'")
        if not isinstance(url, str) or not url.startswith(("http://", "https://")):
            raise ValueError(f"Feed source '{name}' has invalid 'url'")
        if not isinstance(category, str) or not category.strip():
            raise ValueError(f"Feed source '{name}' has invalid 'category'")
        if not isinstance(enabled, bool):
            raise ValueError(f"Feed source '{name}' has non-boolean 'enabled'")
        if not isinstance(source_type, str) or source_type.strip().lower() not in _SOURCE_TYPE_SET:
            raise ValueError(
                f"Feed source '{name}' has invalid 'source_type': {source_type!r}"
            )

        normalized_stream_hint: str | None = None
        if stream_hint is not None:
            if not isinstance(stream_hint, str) or stream_hint.strip().lower() not in _TOOL_STREAM_SET:
                raise ValueError(
                    f"Feed source '{name}' has invalid 'stream_hint': {stream_hint!r}"
                )
            normalized_stream_hint = stream_hint.strip().lower()

        if isinstance(min_points, bool) or not isinstance(min_points, int) or min_points < 0:
            raise ValueError(
                f"Feed source '{name}' has invalid 'min_points': {min_points!r}"
            )

        sources.append(
            FeedSource(
                name=name.strip(),
                url=url.strip(),
                category=category.strip(),
                enabled=enabled,
                source_type=source_type.strip().lower(),
                stream_hint=normalized_stream_hint,
                min_points=min_points,
            )
        )

    return sources
