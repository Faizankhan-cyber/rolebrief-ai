from datetime import datetime, timezone

import httpx

from pipeline.health import (
    check_briefing_health,
    check_url_health,
    verify_briefings_health,
)
from pipeline.models import CuratedBriefing

FIXED_NOW = datetime(2026, 12, 16, 8, 0, tzinfo=timezone.utc)


def make_briefing(**overrides) -> CuratedBriefing:
    base = dict(
        title="KubeWhisper",
        source_name="Show HN",
        source_url="https://news.ycombinator.com/item?id=101",
        tool_url="https://kubewhisper.dev",
        published_at=FIXED_NOW,
        roles=["cloud-engineer"],
        summary="Kubernetes cost explainer.",
        why_it_matters="Cuts GPU waste.",
    )
    base.update(overrides)
    return CuratedBriefing(**base)


def mock_client(handler) -> httpx.Client:
    return httpx.Client(transport=httpx.MockTransport(handler), follow_redirects=True)


def test_check_url_health_returns_active_for_200():
    with mock_client(lambda req: httpx.Response(200)) as client:
        assert check_url_health("https://kubewhisper.dev", client) == "active"


def test_check_url_health_falls_back_to_get_on_405():
    methods: list[str] = []

    def handler(request: httpx.Request) -> httpx.Response:
        methods.append(request.method)
        if request.method == "HEAD":
            return httpx.Response(405)
        return httpx.Response(200)

    with mock_client(handler) as client:
        assert check_url_health("https://tool.example.com", client) == "active"

    assert methods == ["HEAD", "GET"]


def test_check_url_health_returns_offline_on_404_and_timeout():
    with mock_client(lambda req: httpx.Response(404)) as client:
        assert check_url_health("https://dead.example.com", client) == "offline"

    def timeout_handler(request: httpx.Request) -> httpx.Response:
        raise httpx.ConnectTimeout("timeout", request=request)

    with mock_client(timeout_handler) as client:
        assert check_url_health("https://slow.example.com", client) == "offline"


def test_check_url_health_returns_unknown_for_invalid_scheme():
    with mock_client(lambda req: httpx.Response(200)) as client:
        assert check_url_health("ftp://files.example.com", client) == "unknown"


def test_verify_briefings_health_stamps_status_and_timestamp():
    def handler(request: httpx.Request) -> httpx.Response:
        if request.url.host == "kubewhisper.dev":
            return httpx.Response(200)
        return httpx.Response(503)

    briefings = [
        make_briefing(tool_url="https://kubewhisper.dev"),
        make_briefing(title="BrokenTool", tool_url="https://broken.example.com"),
    ]

    with mock_client(handler) as client:
        verified = verify_briefings_health(briefings, client=client, now=FIXED_NOW)

    assert [b.health_status for b in verified] == ["active", "offline"]
    assert all(b.last_checked_at == FIXED_NOW for b in verified)
