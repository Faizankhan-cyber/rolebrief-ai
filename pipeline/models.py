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


@dataclass(frozen=True)
class FeedSource:
    """Configuration for a single RSS/Atom feed source."""

    name: str
    url: str
    category: str
    enabled: bool = True


@dataclass(frozen=True)
class RawArticle:
    """Normalized raw article item extracted from an RSS/Atom feed."""

    title: str
    source_name: str
    source_url: str
    published_at: datetime
    raw_summary: str
    category: str


@dataclass(frozen=True)
class CuratedBriefing:
    """AI-curated, role-tagged briefing ready for storage in public.updates."""

    title: str
    source_name: str
    source_url: str
    published_at: datetime
    roles: list[str]
    summary: str
    why_it_matters: str
    action_item: str | None = None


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

        if not isinstance(name, str) or not name.strip():
            raise ValueError(f"Feed source at index {index} has invalid 'name'")
        if not isinstance(url, str) or not url.startswith(("http://", "https://")):
            raise ValueError(f"Feed source '{name}' has invalid 'url'")
        if not isinstance(category, str) or not category.strip():
            raise ValueError(f"Feed source '{name}' has invalid 'category'")
        if not isinstance(enabled, bool):
            raise ValueError(f"Feed source '{name}' has non-boolean 'enabled'")

        sources.append(
            FeedSource(
                name=name.strip(),
                url=url.strip(),
                category=category.strip(),
                enabled=enabled,
            )
        )

    return sources
