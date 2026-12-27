from datetime import datetime, timezone
import json

import httpx
import pytest

from pipeline.models import CuratedBriefing
from pipeline.storage import SupabaseStorage, briefing_to_row

PUBLISHED_AT = datetime(2026, 12, 8, 15, 30, tzinfo=timezone.utc)


def make_briefing(
    *,
    title: str = "Copilot Fusion Cuts Costs",
    source_name: str = "GitHub Blog",
    source_url: str = "https://blog.github.com/ai-and-ml/copilot-fusion",
    published_at: datetime = PUBLISHED_AT,
    roles: list[str] | None = None,
    summary: str = "Adaptive model routing cuts token spend by 67%.",
    why_it_matters: str = "Makes agentic workflows viable at team scale.",
    action_item: str | None = "Test model routing in CI.",
) -> CuratedBriefing:
    return CuratedBriefing(
        title=title,
        source_name=source_name,
        source_url=source_url,
        published_at=published_at,
        roles=roles if roles is not None else ["software-developer"],
        summary=summary,
        why_it_matters=why_it_matters,
        action_item=action_item,
    )


def mock_client(handler) -> httpx.Client:
    return httpx.Client(transport=httpx.MockTransport(handler))


# --- auth headers -----------------------------------------------------------


def test_opaque_secret_key_omits_bearer_authorization_header():
    seen_headers: dict[str, str] = {}

    def handler(request: httpx.Request) -> httpx.Response:
        seen_headers.update({k.lower(): v for k, v in request.headers.items()})
        return httpx.Response(200, json=[])

    with mock_client(handler) as client:
        storage = SupabaseStorage(
            "https://proj.supabase.co",
            "sb_secret_opaque_key_123",
            client=client,
        )
        storage.get_existing_urls()

    assert seen_headers["apikey"] == "sb_secret_opaque_key_123"
    assert seen_headers["content-type"] == "application/json"
    assert "authorization" not in seen_headers


def test_legacy_jwt_key_includes_bearer_authorization_header():
    seen_headers: dict[str, str] = {}
    jwt_key = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.payload.sig"

    def handler(request: httpx.Request) -> httpx.Response:
        seen_headers.update({k.lower(): v for k, v in request.headers.items()})
        return httpx.Response(200, json=[])

    with mock_client(handler) as client:
        storage = SupabaseStorage(
            "https://proj.supabase.co",
            jwt_key,
            client=client,
        )
        storage.get_existing_urls()

    assert seen_headers["apikey"] == jwt_key
    assert seen_headers["authorization"] == f"Bearer {jwt_key}"


# --- from_env ---------------------------------------------------------------


def test_from_env_strips_trailing_slash(monkeypatch):
    monkeypatch.setenv("SUPABASE_URL", "https://proj.supabase.co///")
    monkeypatch.setenv("SUPABASE_SECRET_KEY", "sb_secret_abc")

    with mock_client(lambda req: httpx.Response(200, json=[])) as client:
        storage = SupabaseStorage.from_env(client=client)

    assert storage.supabase_url == "https://proj.supabase.co"
    assert storage.secret_key == "sb_secret_abc"


@pytest.mark.parametrize(
    ("url", "key", "missing_name"),
    [
        ("", "sb_secret_abc", "SUPABASE_URL"),
        ("https://proj.supabase.co", "", "SUPABASE_SECRET_KEY"),
    ],
)
def test_from_env_raises_when_vars_missing(monkeypatch, url, key, missing_name):
    monkeypatch.setenv("SUPABASE_URL", url)
    monkeypatch.setenv("SUPABASE_SECRET_KEY", key)

    with pytest.raises(ValueError, match=missing_name):
        SupabaseStorage.from_env()


# --- get_existing_urls ------------------------------------------------------


def test_get_existing_urls_queries_updates_and_returns_set():
    captured: list[httpx.Request] = []

    def handler(request: httpx.Request) -> httpx.Response:
        captured.append(request)
        return httpx.Response(
            200,
            json=[
                {"source_url": "https://example.com/1"},
                {"source_url": "https://example.com/2"},
                {"source_url": "https://example.com/1"},
            ],
        )

    with mock_client(handler) as client:
        storage = SupabaseStorage(
            "https://proj.supabase.co/",
            "sb_secret_123",
            client=client,
        )
        urls = storage.get_existing_urls(limit=250)

    assert urls == {"https://example.com/1", "https://example.com/2"}
    assert len(captured) == 1
    req = captured[0]
    assert req.method == "GET"
    assert req.url.path == "/rest/v1/updates"
    assert req.url.params["select"] == "source_url"
    assert req.url.params["order"] == "published_at.desc"
    assert req.url.params["limit"] == "250"


# --- briefing_to_row --------------------------------------------------------


def test_briefing_to_row_matches_updates_schema():
    checked_at = datetime(2026, 12, 8, 16, 0, tzinfo=timezone.utc)
    briefing = CuratedBriefing(
        title="Copilot Fusion Cuts Costs",
        source_name="GitHub Blog",
        source_url="https://blog.github.com/ai-and-ml/copilot-fusion",
        published_at=PUBLISHED_AT,
        roles=["software-developer", "security-analyst"],
        summary="Adaptive model routing cuts token spend by 67%.",
        why_it_matters="Makes agentic workflows viable at team scale.",
        action_item="Test model routing in CI.",
        tool_url="https://copilot.github.com",
        pricing_tier="freemium",
        tool_category="coding",
        launch_type="major_release",
        tagline="Adaptive model routing for repo-wide coding workflows",
        stream="dev_tools",
        architecture_type="native_model",
        underlying_model="Claude Sonnet / GPT-5",
        supports_byok=True,
        supports_local=False,
        health_status="active",
        last_checked_at=checked_at,
        repo_url="https://github.com/github/copilot-fusion",
        benchmark_prompt="Refactor auth middleware",
        benchmark_output="Generated clean diff with zero regressions",
    )
    row = briefing_to_row(briefing)

    assert row == {
        "title": "Copilot Fusion Cuts Costs",
        "source_name": "GitHub Blog",
        "source_url": "https://blog.github.com/ai-and-ml/copilot-fusion",
        "published_at": "2026-12-08T15:30:00+00:00",
        "roles": ["software-developer", "security-analyst"],
        "summary": "Adaptive model routing cuts token spend by 67%.",
        "why_it_matters": "Makes agentic workflows viable at team scale.",
        "action_item": "Test model routing in CI.",
        "tool_url": "https://copilot.github.com",
        "pricing_tier": "freemium",
        "tool_category": "coding",
        "launch_type": "major_release",
        "tagline": "Adaptive model routing for repo-wide coding workflows",
        "stream": "dev_tools",
        "architecture_type": "native_model",
        "underlying_model": "Claude Sonnet / GPT-5",
        "supports_byok": True,
        "supports_local": False,
        "health_status": "active",
        "last_checked_at": "2026-12-08T16:00:00+00:00",
        "repo_url": "https://github.com/github/copilot-fusion",
        "benchmark_prompt": "Refactor auth middleware",
        "benchmark_output": "Generated clean diff with zero regressions",
    }


# --- upsert_briefings -------------------------------------------------------


def test_upsert_briefings_empty_list_makes_no_http_request():
    called = False

    def handler(request: httpx.Request) -> httpx.Response:
        nonlocal called
        called = True
        return httpx.Response(201, json=[])

    with mock_client(handler) as client:
        storage = SupabaseStorage(
            "https://proj.supabase.co",
            "sb_secret_123",
            client=client,
        )
        count = storage.upsert_briefings([])

    assert count == 0
    assert called is False


def test_upsert_briefings_posts_with_on_conflict_and_prefer_header():
    captured: list[httpx.Request] = []

    def handler(request: httpx.Request) -> httpx.Response:
        captured.append(request)
        body = json.loads(request.content.decode("utf-8"))
        return httpx.Response(201, json=body)

    briefings = [
        make_briefing(title="First", source_url="https://example.com/1"),
        make_briefing(title="Second", source_url="https://example.com/2"),
    ]

    with mock_client(handler) as client:
        storage = SupabaseStorage(
            "https://proj.supabase.co",
            "sb_secret_123",
            client=client,
        )
        count = storage.upsert_briefings(briefings)

    assert count == 2
    assert len(captured) == 1
    req = captured[0]
    assert req.method == "POST"
    assert req.url.path == "/rest/v1/updates"
    assert req.url.params["on_conflict"] == "source_url"
    assert (
        req.headers["prefer"]
        == "resolution=merge-duplicates,return=representation"
    )
    payload = json.loads(req.content.decode("utf-8"))
    assert [row["source_url"] for row in payload] == [
        "https://example.com/1",
        "https://example.com/2",
    ]


def test_get_records_for_health_check_and_update_health_status():
    captured: list[httpx.Request] = []

    def handler(request: httpx.Request) -> httpx.Response:
        captured.append(request)
        if request.method == "GET":
            return httpx.Response(
                200,
                json=[{"id": "uuid-1", "source_url": "https://example.com/1"}],
            )
        return httpx.Response(204)

    with mock_client(handler) as client:
        storage = SupabaseStorage("https://proj.supabase.co", "sb_secret_123", client=client)
        rows = storage.get_records_for_health_check(limit=10)
        storage.update_health_status("uuid-1", "stale_90d", PUBLISHED_AT)

    assert len(rows) == 1
    assert captured[0].method == "GET"
    assert captured[0].url.params["limit"] == "10"
    assert captured[1].method == "PATCH"
    assert captured[1].url.params["id"] == "eq.uuid-1"
    patch_body = json.loads(captured[1].content.decode("utf-8"))
    assert patch_body == {
        "health_status": "stale_90d",
        "last_checked_at": "2026-12-08T15:30:00+00:00",
    }

