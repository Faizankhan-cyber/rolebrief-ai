import json
from pathlib import Path

import pytest

from pipeline.models import (
    ARCHITECTURE_TYPES,
    HEALTH_STATUSES,
    LAUNCH_TYPES,
    PRICING_TIERS,
    TOOL_CATEGORIES,
    TOOL_STREAMS,
    load_sources,
    normalize_architecture_type,
    normalize_health_status,
    normalize_launch_type,
    normalize_optional_url,
    normalize_pricing_tier,
    normalize_tool_category,
    normalize_tool_stream,
)


def test_v2_metadata_constants_match_postgres_schema():
    assert PRICING_TIERS == (
        "free",
        "free_api",
        "freemium",
        "open_source",
        "paid",
        "unknown",
    )
    assert TOOL_CATEGORIES == (
        "coding",
        "design",
        "cloud_devops",
        "security",
        "data_ai",
        "productivity",
        "automation",
        "other",
    )
    assert LAUNCH_TYPES == ("new_tool", "major_release", "open_source_drop")
    assert TOOL_STREAMS == ("dev_tools", "ai_agents", "study_productivity")
    assert ARCHITECTURE_TYPES == (
        "native_model",
        "open_source",
        "api_wrapper",
        "unknown",
    )
    assert HEALTH_STATUSES == ("active", "stale_90d", "offline", "unknown")


def test_normalizers_accept_valid_and_fallback_for_unknown():
    assert normalize_pricing_tier("  FREE_API ") == "free_api"
    assert normalize_pricing_tier("enterprise") == "unknown"
    assert normalize_pricing_tier(None) == "unknown"

    assert normalize_tool_category("Cloud_DevOps") == "cloud_devops"
    assert normalize_tool_category("gaming") == "other"

    assert normalize_launch_type("Open_Source_Drop") == "open_source_drop"
    assert normalize_launch_type("blog_post") == "new_tool"

    assert normalize_tool_stream("AI_Agents") == "ai_agents"
    assert normalize_tool_stream("news") == "dev_tools"

    assert normalize_architecture_type("Native_Model") == "native_model"
    assert normalize_architecture_type("magic") == "unknown"

    assert normalize_health_status("Stale_90d") == "stale_90d"
    assert normalize_health_status("broken") == "unknown"


def test_normalize_optional_url():
    assert normalize_optional_url(" https://github.com/org/repo ") == "https://github.com/org/repo"
    assert normalize_optional_url("http://example.com") == "http://example.com"
    assert normalize_optional_url("javascript:alert(1)") is None
    assert normalize_optional_url("   ") is None
    assert normalize_optional_url(None) is None


def test_load_sources_supports_source_type_and_defaults_to_rss(tmp_path: Path):
    cfg = tmp_path / "sources.json"
    cfg.write_text(
        json.dumps(
            [
                {
                    "name": "RSS Source",
                    "url": "https://example.com/rss.xml",
                    "category": "launch-directory",
                },
                {
                    "name": "Show HN",
                    "url": "https://hn.algolia.com/api/v1/search_by_date?tags=show_hn",
                    "category": "launch-directory",
                    "source_type": "hn_show",
                    "enabled": True,
                },
            ]
        ),
        encoding="utf-8",
    )

    sources = load_sources(cfg)
    assert [s.source_type for s in sources] == ["rss", "hn_show"]


def test_load_sources_rejects_invalid_source_type(tmp_path: Path):
    cfg = tmp_path / "bad.json"
    cfg.write_text(
        json.dumps(
            [
                {
                    "name": "Bad Source",
                    "url": "https://example.com/feed",
                    "category": "launch-directory",
                    "source_type": "graphql",
                }
            ]
        ),
        encoding="utf-8",
    )

    with pytest.raises(ValueError, match="source_type"):
        load_sources(cfg)


def test_default_sources_json_loads_valid_v2_launch_sources():
    sources_file = Path(__file__).resolve().parent.parent / "sources.json"
    sources = load_sources(sources_file)

    assert len(sources) >= 10
    names = {source.name for source in sources}
    assert "Product Hunt" in names
    assert "Show HN" in names
    assert "GitHub AI Repos" in names
    assert "GitHub Trending" in names
    assert "r/webdev" in names
    assert "r/ArtificialInteligence" in names
    assert any(source.source_type == "hn_show" for source in sources)
    assert any(source.source_type == "github_search" for source in sources)
    assert all(source.enabled for source in sources)


def test_load_sources_validates_stream_hint_and_min_points(tmp_path: Path):
    cfg = tmp_path / "sources.json"
    cfg.write_text(
        json.dumps(
            [
                {
                    "name": "GitHub AI Repos",
                    "url": "https://api.github.com/search/repositories?q=ai",
                    "category": "open-source",
                    "source_type": "github_search",
                    "stream_hint": "AI_Agents",
                    "min_points": 25,
                }
            ]
        ),
        encoding="utf-8",
    )

    sources = load_sources(cfg)
    assert len(sources) == 1
    assert sources[0].source_type == "github_search"
    assert sources[0].stream_hint == "ai_agents"
    assert sources[0].min_points == 25

    bad_stream = tmp_path / "bad_stream.json"
    bad_stream.write_text(
        json.dumps(
            [
                {
                    "name": "Bad Stream",
                    "url": "https://example.com/feed",
                    "category": "open-source",
                    "stream_hint": "invalid_stream",
                }
            ]
        ),
        encoding="utf-8",
    )
    with pytest.raises(ValueError, match="stream_hint"):
        load_sources(bad_stream)

    bad_points = tmp_path / "bad_points.json"
    bad_points.write_text(
        json.dumps(
            [
                {
                    "name": "Bad Points",
                    "url": "https://example.com/feed",
                    "category": "open-source",
                    "min_points": -5,
                }
            ]
        ),
        encoding="utf-8",
    )
    with pytest.raises(ValueError, match="min_points"):
        load_sources(bad_points)

