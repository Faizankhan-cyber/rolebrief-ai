import logging
import time
from datetime import datetime, timezone

import httpx
import pytest

from pipeline import fetcher
from pipeline.fetcher import (
    extract_github_repo_url,
    fetch_all_feeds,
    fetch_feed,
    normalize_entry,
    normalize_github_repo,
    normalize_hn_hit,
    parse_entry_date,
    strip_html,
)
from pipeline.models import FeedSource, RawArticle

SAMPLE_RSS = b"""<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
  <channel>
    <title>Sample Feed</title>
    <link>https://example.com/</link>
    <description>Sample</description>
    <item>
      <title>First Post</title>
      <link>https://example.com/posts/first</link>
      <description>&lt;p&gt;Hello &lt;b&gt;world&lt;/b&gt;&lt;/p&gt;</description>
      <pubDate>Mon, 08 Dec 2026 05:00:00 GMT</pubDate>
    </item>
    <item>
      <title>Second Post</title>
      <link>https://example.com/posts/second</link>
      <description>Plain summary</description>
      <pubDate>Sun, 07 Dec 2026 18:00:00 GMT</pubDate>
    </item>
    <item>
      <title>No Link Post</title>
      <description>Should be dropped</description>
    </item>
  </channel>
</rss>
"""

ORIGINAL_CLIENT = httpx.Client


def make_source(name: str = "Feed", url: str = "https://example.com/feed", **kwargs):
    return FeedSource(name=name, url=url, category="test", **kwargs)


def mock_client(handler) -> httpx.Client:
    return httpx.Client(transport=httpx.MockTransport(handler), follow_redirects=True)


@pytest.fixture
def patch_client(monkeypatch):
    """Make fetch_all_feeds build its client on top of a MockTransport."""

    def install(handler):
        def factory(**kwargs):
            kwargs["transport"] = httpx.MockTransport(handler)
            return ORIGINAL_CLIENT(**kwargs)

        monkeypatch.setattr(fetcher.httpx, "Client", factory)

    return install


# --- strip_html -------------------------------------------------------------


def test_strip_html_removes_nested_tags():
    html = "<div><p>Hello <b>big <i>wide</i></b> world</p></div>"
    assert strip_html(html) == "Hello big wide world"


def test_strip_html_decodes_entities():
    assert strip_html("Tom &amp; Jerry said &quot;hi&quot; &#39;there&#39;") == (
        "Tom & Jerry said \"hi\" 'there'"
    )


def test_strip_html_collapses_whitespace_and_newlines():
    assert strip_html("  one\n\n\ttwo    three \r\n four  ") == "one two three four"


def test_strip_html_drops_script_and_style_content():
    html = "<style>.a{color:red}</style><script>alert(1)</script><p>Visible</p>"
    assert strip_html(html) == "Visible"


def test_strip_html_truncates_at_500_characters():
    result = strip_html("<p>" + "word " * 400 + "</p>")
    assert len(result) == 500
    assert result.endswith("…")


def test_strip_html_leaves_short_text_untruncated():
    text = "a" * 500
    assert strip_html(text) == text


def test_strip_html_handles_empty_input():
    assert strip_html("") == ""


# --- parse_entry_date -------------------------------------------------------


def test_parse_entry_date_uses_published_parsed():
    entry = {"published_parsed": time.struct_time((2026, 12, 8, 5, 0, 0, 1, 342, 0))}
    result = parse_entry_date(entry)
    assert result == datetime(2026, 12, 8, 5, 0, tzinfo=timezone.utc)
    assert result.tzinfo == timezone.utc


def test_parse_entry_date_falls_back_to_updated_parsed():
    entry = {"updated_parsed": time.struct_time((2026, 12, 7, 18, 30, 0, 0, 341, 0))}
    result = parse_entry_date(entry)
    assert result == datetime(2026, 12, 7, 18, 30, tzinfo=timezone.utc)
    assert result.tzinfo == timezone.utc


def test_parse_entry_date_prefers_published_over_updated():
    entry = {
        "published_parsed": time.struct_time((2026, 12, 1, 0, 0, 0, 1, 335, 0)),
        "updated_parsed": time.struct_time((2026, 12, 5, 0, 0, 0, 5, 339, 0)),
    }
    assert parse_entry_date(entry) == datetime(2026, 12, 1, tzinfo=timezone.utc)


def test_parse_entry_date_accepts_plain_tuples():
    entry = {"published_parsed": (2026, 12, 8, 5, 0, 0, 1, 342, 0)}
    assert parse_entry_date(entry) == datetime(2026, 12, 8, 5, 0, tzinfo=timezone.utc)


def test_parse_entry_date_falls_back_to_now_when_missing():
    before = datetime.now(timezone.utc)
    result = parse_entry_date({})
    after = datetime.now(timezone.utc)
    assert result.tzinfo == timezone.utc
    assert before <= result <= after


# --- normalize_entry --------------------------------------------------------


def test_normalize_entry_extracts_clean_article_from_summary():
    entry = {
        "title": "  A &amp; B  ",
        "link": " https://example.com/post ",
        "summary": "<p>Summary <b>text</b></p>",
        "published_parsed": (2026, 12, 8, 5, 0, 0, 1, 342, 0),
    }
    article = normalize_entry(entry, make_source(name="Src"))

    assert article == RawArticle(
        title="A & B",
        source_name="Src",
        source_url="https://example.com/post",
        published_at=datetime(2026, 12, 8, 5, 0, tzinfo=timezone.utc),
        raw_summary="Summary text",
        category="test",
    )


def test_normalize_entry_uses_description_when_summary_missing():
    entry = {
        "title": "T",
        "link": "https://example.com/p",
        "description": "<i>Desc</i>",
    }
    assert normalize_entry(entry, make_source()).raw_summary == "Desc"


def test_normalize_entry_uses_content_when_no_summary_or_description():
    entry = {
        "title": "T",
        "link": "https://example.com/p",
        "content": [{"value": "<div>Body &amp; more</div>"}],
    }
    assert normalize_entry(entry, make_source()).raw_summary == "Body & more"


def test_normalize_entry_defaults_to_empty_summary():
    entry = {"title": "T", "link": "https://example.com/p"}
    assert normalize_entry(entry, make_source()).raw_summary == ""


@pytest.mark.parametrize(
    "entry",
    [
        {"link": "https://example.com/p"},
        {"title": "", "link": "https://example.com/p"},
        {"title": "   ", "link": "https://example.com/p"},
        {"title": "T"},
        {"title": "T", "link": ""},
        {"title": "T", "link": "javascript:alert(1)"},
        {"title": "T", "link": "/relative/path"},
        {"title": "T", "link": "ftp://example.com/file"},
        {"title": "T", "link": "mailto:someone@example.com"},
    ],
)
def test_normalize_entry_returns_none_for_unusable_entries(entry):
    assert normalize_entry(entry, make_source()) is None


def test_normalize_entry_accepts_http_and_https():
    for url in ("http://example.com/p", "https://example.com/p"):
        article = normalize_entry({"title": "T", "link": url}, make_source())
        assert article is not None
        assert article.source_url == url


# --- fetch_feed -------------------------------------------------------------


def test_fetch_feed_returns_normalized_articles():
    requests: list[httpx.Request] = []

    def handler(request: httpx.Request) -> httpx.Response:
        requests.append(request)
        return httpx.Response(200, content=SAMPLE_RSS)

    with mock_client(handler) as client:
        articles = fetch_feed(make_source(name="Sample"), client)

    assert len(requests) == 1
    assert [a.title for a in articles] == ["First Post", "Second Post"]
    assert all(a.source_name == "Sample" for a in articles)
    assert articles[0].source_url == "https://example.com/posts/first"
    assert articles[0].raw_summary == "Hello world"
    assert articles[0].published_at == datetime(2026, 12, 8, 5, 0, tzinfo=timezone.utc)


def test_fetch_feed_isolates_http_500(caplog):
    def handler(request: httpx.Request) -> httpx.Response:
        return httpx.Response(500)

    with caplog.at_level(logging.WARNING, logger="pipeline.fetcher"):
        with mock_client(handler) as client:
            assert fetch_feed(make_source(name="Broken"), client) == []

    assert "Broken" in caplog.text


def test_fetch_feed_isolates_timeout(caplog):
    def handler(request: httpx.Request) -> httpx.Response:
        raise httpx.ReadTimeout("timed out", request=request)

    with caplog.at_level(logging.WARNING, logger="pipeline.fetcher"):
        with mock_client(handler) as client:
            assert fetch_feed(make_source(name="Slow"), client) == []

    assert "Slow" in caplog.text


def test_fetch_feed_handles_malformed_xml(caplog):
    def handler(request: httpx.Request) -> httpx.Response:
        return httpx.Response(200, content=b"<html><body><not-a-feed")

    with caplog.at_level(logging.WARNING, logger="pipeline.fetcher"):
        with mock_client(handler) as client:
            assert fetch_feed(make_source(name="Garbage"), client) == []

    assert "Garbage" in caplog.text


def test_fetch_feed_sends_request_to_source_url():
    seen: list[str] = []

    def handler(request: httpx.Request) -> httpx.Response:
        seen.append(str(request.url))
        return httpx.Response(200, content=SAMPLE_RSS)

    with mock_client(handler) as client:
        fetch_feed(make_source(url="https://example.com/special/feed.xml"), client)

    assert seen == ["https://example.com/special/feed.xml"]


# --- fetch_all_feeds --------------------------------------------------------


def test_fetch_all_feeds_combines_healthy_feeds(patch_client):
    patch_client(lambda request: httpx.Response(200, content=SAMPLE_RSS))
    sources = [
        make_source(name="A", url="https://a.example.com/feed"),
        make_source(name="B", url="https://b.example.com/feed"),
    ]

    articles = fetch_all_feeds(sources)

    assert len(articles) == 4
    assert {a.source_name for a in articles} == {"A", "B"}


def test_fetch_all_feeds_isolates_failures(patch_client):
    def handler(request: httpx.Request) -> httpx.Response:
        host = request.url.host
        if host == "down.example.com":
            return httpx.Response(500)
        if host == "slow.example.com":
            raise httpx.ConnectTimeout("timed out", request=request)
        return httpx.Response(200, content=SAMPLE_RSS)

    patch_client(handler)
    sources = [
        make_source(name="Down", url="https://down.example.com/feed"),
        make_source(name="Slow", url="https://slow.example.com/feed"),
        make_source(name="Healthy", url="https://ok.example.com/feed"),
    ]

    articles = fetch_all_feeds(sources)

    assert len(articles) == 2
    assert {a.source_name for a in articles} == {"Healthy"}


def test_fetch_all_feeds_skips_disabled_sources(patch_client):
    requested_hosts: list[str] = []

    def handler(request: httpx.Request) -> httpx.Response:
        requested_hosts.append(request.url.host)
        return httpx.Response(200, content=SAMPLE_RSS)

    patch_client(handler)
    sources = [
        make_source(name="On", url="https://on.example.com/feed"),
        make_source(name="Off", url="https://off.example.com/feed", enabled=False),
    ]

    articles = fetch_all_feeds(sources)

    assert requested_hosts == ["on.example.com"]
    assert {a.source_name for a in articles} == {"On"}


def test_fetch_all_feeds_returns_empty_for_no_sources(patch_client):
    patch_client(lambda request: httpx.Response(200, content=SAMPLE_RSS))
    assert fetch_all_feeds([]) == []


def test_fetch_all_feeds_sets_user_agent(patch_client):
    agents: list[str] = []

    def handler(request: httpx.Request) -> httpx.Response:
        agents.append(request.headers["user-agent"])
        return httpx.Response(200, content=SAMPLE_RSS)

    patch_client(handler)
    fetch_all_feeds([make_source()])

    assert agents == ["RoleBriefBot/1.0"]


# --- GitHub repo extraction & Show HN API -----------------------------------


def test_extract_github_repo_url_normalizes_and_skips_non_repos():
    assert (
        extract_github_repo_url("Check https://github.com/acme/agent-cli.git for code")
        == "https://github.com/acme/agent-cli"
    )
    assert (
        extract_github_repo_url("https://github.com/trending/python")
        is None
    )
    assert (
        extract_github_repo_url("https://github.com/orgs/acme")
        is None
    )


def test_normalize_entry_populates_repo_url_for_github_links():
    entry = {
        "title": "PatchPilot CLI",
        "link": "https://github.com/acme/patchpilot/releases/tag/v1.0",
        "summary": "Open-source terminal agent.",
    }
    article = normalize_entry(entry, make_source(name="GitHub Trending"))
    assert article is not None
    assert article.repo_url == "https://github.com/acme/patchpilot"


def test_normalize_hn_hit_extracts_tool_and_repo_urls():
    source = make_source(
        name="Show HN",
        url="https://hn.algolia.com/api/v1/search_by_date?tags=show_hn",
        source_type="hn_show",
    )
    hit = {
        "objectID": "42990011",
        "title": "Show HN: LocalEval – offline LLM eval CLI",
        "url": "https://github.com/acme/localeval",
        "story_text": "<p>Runs golden test sets locally.</p>",
        "points": 142,
        "num_comments": 38,
        "created_at_i": 1796706000,
    }

    article = normalize_hn_hit(hit, source)
    assert article is not None
    assert article.title == "LocalEval – offline LLM eval CLI"
    assert article.points_or_stars == 142
    assert article.source_url == "https://news.ycombinator.com/item?id=42990011"
    assert article.tool_url == "https://github.com/acme/localeval"
    assert article.repo_url == "https://github.com/acme/localeval"
    assert "Runs golden test sets locally." in article.raw_summary
    assert "142 points" in article.raw_summary


def test_normalize_hn_hit_filters_below_min_points():
    source = make_source(
        name="Show HN",
        url="https://hn.algolia.com/api/v1/search_by_date?tags=show_hn",
        source_type="hn_show",
        min_points=10,
    )
    low_signal = {
        "objectID": "100",
        "title": "Show HN: Tiny demo",
        "points": 3,
    }
    assert normalize_hn_hit(low_signal, source) is None


def test_fetch_feed_dispatches_hn_show_json():
    payload = {
        "hits": [
            {
                "objectID": "999",
                "title": "Show HN: KubeWhisper",
                "url": "https://kubewhisper.dev",
                "points": 88,
                "num_comments": 19,
                "created_at": "2026-12-08T10:00:00Z",
            },
            {
                "objectID": "",
                "title": "Invalid hit",
            },
        ]
    }
    source = make_source(
        name="Show HN",
        url="https://hn.algolia.com/api/v1/search_by_date?tags=show_hn",
        source_type="hn_show",
    )

    with mock_client(lambda req: httpx.Response(200, json=payload)) as client:
        articles = fetch_feed(source, client)

    assert len(articles) == 1
    assert articles[0].title == "KubeWhisper"
    assert articles[0].tool_url == "https://kubewhisper.dev"
    assert articles[0].source_url == "https://news.ycombinator.com/item?id=999"
    assert articles[0].points_or_stars == 88
    assert articles[0].published_at == datetime(2026, 12, 8, 10, 0, tzinfo=timezone.utc)


def test_normalize_github_repo_extracts_homepage_stars_and_skips_archived():
    source = make_source(
        name="GitHub AI Repos",
        url="https://api.github.com/search/repositories?q=ai",
        source_type="github_search",
        stream_hint="ai_agents",
        min_points=25,
    )
    repo = {
        "full_name": "acme/patchpilot-cli",
        "html_url": "https://github.com/acme/patchpilot-cli",
        "homepage": "https://patchpilot.dev",
        "description": "Terminal AI agent for CI triage.",
        "stargazers_count": 320,
        "language": "Python",
        "topics": ["ai", "agent", "cli"],
        "pushed_at": "2026-12-27T08:00:00Z",
        "archived": False,
    }
    article = normalize_github_repo(repo, source)
    assert article is not None
    assert article.title == "acme/patchpilot-cli"
    assert article.tool_url == "https://patchpilot.dev"
    assert article.repo_url == "https://github.com/acme/patchpilot-cli"
    assert article.points_or_stars == 320
    assert article.stream_hint == "ai_agents"
    assert "320 stars" in article.raw_summary
    assert "Python" in article.raw_summary

    archived = {**repo, "archived": True}
    assert normalize_github_repo(archived, source) is None

    low_stars = {**repo, "stargazers_count": 10}
    assert normalize_github_repo(low_stars, source) is None


def test_fetch_feed_dispatches_github_search_with_optional_token(monkeypatch):
    captured_headers: list[dict[str, str]] = []
    payload = {
        "items": [
            {
                "full_name": "acme/evalbench",
                "html_url": "https://github.com/acme/evalbench",
                "homepage": "",
                "description": "Local LLM eval runner",
                "stargazers_count": 150,
                "pushed_at": "2026-12-27T12:00:00Z",
            }
        ]
    }
    source = make_source(
        name="GitHub AI Repos",
        url="https://api.github.com/search/repositories?q=llm",
        source_type="github_search",
        min_points=25,
    )

    def handler(request: httpx.Request) -> httpx.Response:
        captured_headers.append(dict(request.headers))
        return httpx.Response(200, json=payload)

    monkeypatch.setenv("GITHUB_TOKEN", "ghp_test_token")
    with mock_client(handler) as client:
        articles = fetch_feed(source, client)

    assert len(articles) == 1
    assert articles[0].tool_url == "https://github.com/acme/evalbench"
    assert articles[0].repo_url == "https://github.com/acme/evalbench"
    assert captured_headers[0].get("authorization") == "Bearer ghp_test_token"

    monkeypatch.delenv("GITHUB_TOKEN", raising=False)
    with mock_client(handler) as client:
        articles_unauth = fetch_feed(source, client)

    assert len(articles_unauth) == 1
    assert "authorization" not in captured_headers[1]

