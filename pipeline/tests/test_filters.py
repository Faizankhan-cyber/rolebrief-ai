from datetime import datetime, timedelta, timezone

import pytest

from pipeline.filters import (
    apply_filters,
    canonicalize_url,
    cap_per_source,
    deduplicate_articles,
    filter_recent,
    filter_relevant_candidates,
    is_relevant_candidate,
    normalize_title_key,
)
from pipeline.models import RawArticle

FIXED_NOW = datetime(2026, 12, 8, 12, 0, tzinfo=timezone.utc)


def make_article(
    *,
    title: str = "Post",
    source_name: str = "Source A",
    source_url: str = "https://example.com/post",
    published_at: datetime = FIXED_NOW,
    raw_summary: str = "Summary",
    category: str = "ai-models",
) -> RawArticle:
    return RawArticle(
        title=title,
        source_name=source_name,
        source_url=source_url,
        published_at=published_at,
        raw_summary=raw_summary,
        category=category,
    )


# --- canonicalize_url -------------------------------------------------------


def test_canonicalize_url_lowercases_scheme_and_host():
    assert canonicalize_url("HTTPS://Example.COM/Path/Case") == (
        "https://example.com/Path/Case"
    )


def test_canonicalize_url_strips_fragments_and_trailing_slash():
    assert canonicalize_url("https://example.com/blog/post/#comments") == (
        "https://example.com/blog/post"
    )
    assert canonicalize_url("https://example.com/") == "https://example.com/"


@pytest.mark.parametrize(
    ("raw_url", "expected"),
    [
        (
            "https://example.com/p?utm_source=rss&UTM_MEDIUM=feed&utm_campaign=daily&id=42",
            "https://example.com/p?id=42",
        ),
        (
            "https://example.com/p?fbclid=abc&GCLID=def&ref=hn&SOURCE=web&mc_cid=1&MC_EID=2",
            "https://example.com/p",
        ),
        (
            "https://example.com/p?b=2&a=1",
            "https://example.com/p?a=1&b=2",
        ),
    ],
)
def test_canonicalize_url_strips_tracking_and_sorts_query_params(raw_url, expected):
    assert canonicalize_url(raw_url) == expected


def test_canonicalize_url_param_order_invariance():
    u1 = canonicalize_url("https://example.com/search?b=2&a=1&utm_source=x")
    u2 = canonicalize_url("https://example.com/search?a=1&b=2&fbclid=y")
    assert u1 == u2 == "https://example.com/search?a=1&b=2"


# --- filter_recent ----------------------------------------------------------


def test_filter_recent_keeps_within_window_and_drops_older():
    recent = make_article(
        title="Recent",
        published_at=FIXED_NOW - timedelta(hours=12),
    )
    exact_boundary = make_article(
        title="Boundary",
        published_at=FIXED_NOW - timedelta(hours=48),
    )
    too_old = make_article(
        title="Old",
        published_at=FIXED_NOW - timedelta(hours=48, seconds=1),
    )

    result = filter_recent(
        [recent, exact_boundary, too_old],
        max_age_hours=48,
        now=FIXED_NOW,
    )
    assert [a.title for a in result] == ["Recent", "Boundary"]


def test_filter_recent_handles_naive_datetimes_as_utc():
    naive_recent = make_article(
        title="Naive Recent",
        published_at=datetime(2026, 12, 8, 6, 0),  # naive, treated as UTC
    )
    naive_old = make_article(
        title="Naive Old",
        published_at=datetime(2026, 12, 5, 0, 0),
    )

    result = filter_recent(
        [naive_recent, naive_old],
        max_age_hours=48,
        now=FIXED_NOW,
    )
    assert [a.title for a in result] == ["Naive Recent"]


# --- deduplicate_articles ---------------------------------------------------


def test_deduplicate_articles_collapses_tracking_and_trailing_slash_variants():
    first = make_article(
        title="First",
        source_url="https://Example.com/post/?utm_source=rss&id=7#top",
    )
    duplicate = make_article(
        title="Duplicate",
        source_url="https://example.com/post?id=7&fbclid=xyz",
    )
    distinct = make_article(
        title="Distinct",
        source_url="https://example.com/other/",
    )

    result = deduplicate_articles([first, duplicate, distinct])

    assert [a.title for a in result] == ["First", "Distinct"]
    assert result[0].source_url == "https://example.com/post?id=7"
    assert result[1].source_url == "https://example.com/other"


def test_deduplicate_articles_skips_existing_urls():
    existing = {"HTTPS://example.com/already-saved/?ref=newsletter"}
    already_seen = make_article(
        title="Seen",
        source_url="https://example.com/already-saved",
    )
    brand_new = make_article(
        title="New",
        source_url="https://example.com/new-item/",
    )

    result = deduplicate_articles([already_seen, brand_new], existing_urls=existing)

    assert [a.title for a in result] == ["New"]
    assert result[0].source_url == "https://example.com/new-item"


# --- cap_per_source ---------------------------------------------------------


def test_cap_per_source_keeps_newest_per_source_without_starving_others():
    articles = [
        make_article(
            title=f"A-{i}",
            source_name="Source A",
            source_url=f"https://a.example.com/{i}",
            published_at=FIXED_NOW - timedelta(hours=i),
        )
        for i in range(4)
    ] + [
        make_article(
            title="B-0",
            source_name="Source B",
            source_url="https://b.example.com/0",
            published_at=FIXED_NOW - timedelta(hours=10),
        )
    ]

    result = cap_per_source(articles, max_per_source=2)

    assert [a.title for a in result] == ["A-0", "A-1", "B-0"]


# --- apply_filters ----------------------------------------------------------


def test_apply_filters_end_to_end():
    existing = {"https://a.example.com/existing"}

    articles = [
        # Old article -> dropped by recency
        make_article(
            title="Too Old",
            source_name="Source A",
            source_url="https://a.example.com/old",
            published_at=FIXED_NOW - timedelta(hours=72),
        ),
        # Already in DB -> dropped by existing_urls
        make_article(
            title="Already Stored",
            source_name="Source A",
            source_url="https://a.example.com/existing/?utm_source=x",
            published_at=FIXED_NOW - timedelta(hours=1),
        ),
        # Source A newest #1 + duplicate variant
        make_article(
            title="A Newest",
            source_name="Source A",
            source_url="https://a.example.com/1/?utm_campaign=test",
            published_at=FIXED_NOW - timedelta(hours=2),
        ),
        make_article(
            title="A Newest Dup",
            source_name="Source A",
            source_url="https://a.example.com/1#section",
            published_at=FIXED_NOW - timedelta(hours=3),
        ),
        # Source A #2
        make_article(
            title="A Second",
            source_name="Source A",
            source_url="https://a.example.com/2",
            published_at=FIXED_NOW - timedelta(hours=4),
        ),
        # Source A #3 -> dropped by max_per_source=2
        make_article(
            title="A Third",
            source_name="Source A",
            source_url="https://a.example.com/3",
            published_at=FIXED_NOW - timedelta(hours=5),
        ),
        # Source B -> kept even though older than Source A #3
        make_article(
            title="B Only",
            source_name="Source B",
            source_url="https://b.example.com/1/?b=2&a=1",
            published_at=FIXED_NOW - timedelta(hours=10),
        ),
    ]

    result = apply_filters(
        articles,
        max_age_hours=48,
        max_per_source=2,
        existing_urls=existing,
        now=FIXED_NOW,
    )

    assert [a.title for a in result] == ["A Newest", "A Second", "B Only"]
    assert [a.source_url for a in result] == [
        "https://a.example.com/1",
        "https://a.example.com/2",
        "https://b.example.com/1?a=1&b=2",
    ]


# --- relevance pre-filter ---------------------------------------------------


def test_is_relevant_candidate_keeps_ai_sources_and_drops_non_ai_noise():
    ai_blog = make_article(
        title="Weekly Lab Update",
        source_name="OpenAI Releases",
        raw_summary="Short announcement.",
    )
    ai_tool = make_article(
        title="Show HN: LocalEval – offline LLM eval CLI",
        source_name="Show HN",
        raw_summary="Benchmark your prompts locally.",
    )
    vpn_noise = make_article(
        title="armanlife/arman-vpn-client",
        source_name="GitHub Trending",
        raw_summary="Simple desktop VPN client.",
    )
    games_noise = make_article(
        title="Show HN: Serious Games Week – poker, chess, Go, bridge",
        source_name="Show HN",
        raw_summary="Multiplayer card and board game tournament.",
    )

    assert is_relevant_candidate(ai_blog) is True
    assert is_relevant_candidate(ai_tool) is True
    assert is_relevant_candidate(vpn_noise) is False
    assert is_relevant_candidate(games_noise) is False


def test_apply_filters_drops_irrelevant_items_when_relevance_filter_enabled():
    kept = make_article(
        title="Show HN: MCPGuard CLI",
        source_name="Show HN",
        source_url="https://news.ycombinator.com/item?id=1",
        raw_summary="Permission auditor for MCP servers.",
    )
    dropped = make_article(
        title="Show HN: Macwho – Mac address vendor lookup",
        source_name="Show HN",
        source_url="https://news.ycombinator.com/item?id=2",
        raw_summary="Offline OUI lookup tool for macOS.",
    )

    result = apply_filters(
        [kept, dropped],
        max_age_hours=48,
        now=FIXED_NOW,
        enable_relevance_filter=True,
    )
    assert [a.title for a in result] == ["Show HN: MCPGuard CLI"]
    assert len(filter_relevant_candidates([kept, dropped])) == 1


def test_deduplicate_articles_merges_cross_source_titles_keeping_highest_signal():
    assert normalize_title_key("Show HN: PatchPilot-CLI!") == "patchpilot cli"

    ph_item = RawArticle(
        title="PatchPilot CLI",
        source_name="Product Hunt",
        source_url="https://www.producthunt.com/posts/patchpilot-cli",
        tool_url="https://patchpilot.dev/?utm_source=ph",
        published_at=FIXED_NOW,
        raw_summary="Terminal AI agent",
        category="launch-directory",
        points_or_stars=15,
    )
    hn_item = RawArticle(
        title="Show HN: PatchPilot-CLI",
        source_name="Show HN",
        source_url="https://news.ycombinator.com/item?id=9999",
        tool_url="https://patchpilot.dev",
        published_at=FIXED_NOW - timedelta(hours=1),
        raw_summary="Terminal AI agent (210 points)",
        category="launch-directory",
        points_or_stars=210,
    )

    result = deduplicate_articles([ph_item, hn_item])
    assert len(result) == 1
    assert result[0].source_name == "Show HN"
    assert result[0].points_or_stars == 210
    assert result[0].tool_url == "https://patchpilot.dev"

