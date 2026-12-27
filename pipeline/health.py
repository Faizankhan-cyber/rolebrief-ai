from dataclasses import replace
from datetime import datetime, timedelta, timezone
import logging

import httpx

from pipeline.fetcher import USER_AGENT
from pipeline.models import CuratedBriefing

logger = logging.getLogger(__name__)

HEALTH_CHECK_TIMEOUT = 8.0
STALE_THRESHOLD_DAYS = 90
_LIVE_STATUS_CODES = frozenset({401, 403, 429})


def _resolve_utc_now(now: datetime | None) -> datetime:
    if now is None:
        return datetime.now(timezone.utc)
    if now.tzinfo is None:
        return now.replace(tzinfo=timezone.utc)
    return now.astimezone(timezone.utc)


def _parse_published_at(value: datetime | str | None) -> datetime | None:
    if isinstance(value, datetime):
        return _resolve_utc_now(value)
    if isinstance(value, str) and value.strip():
        try:
            parsed = datetime.fromisoformat(value.strip().replace("Z", "+00:00"))
            return _resolve_utc_now(parsed)
        except ValueError:
            return None
    return None


def classify_health_status(
    url_status: str,
    published_at: datetime | str | None = None,
    *,
    now: datetime | None = None,
) -> str:
    """Combine live reachability with 90-day staleness detection."""
    if url_status != "active":
        return url_status

    parsed_date = _parse_published_at(published_at)
    if parsed_date is None:
        return "active"

    reference = _resolve_utc_now(now)
    if reference - parsed_date > timedelta(days=STALE_THRESHOLD_DAYS):
        return "stale_90d"

    return "active"


def check_url_health(url: str, client: httpx.Client) -> str:
    """Return 'active' if the target URL is reachable, or 'offline' if unreachable/broken."""
    target = url.strip()
    if not target.startswith(("http://", "https://")):
        return "unknown"

    try:
        response = client.head(target)
        if response.status_code in (403, 405):
            response = client.get(target)
    except httpx.HTTPError as exc:
        logger.debug("Health check failed for %s: %s", target, exc)
        return "offline"

    if 200 <= response.status_code < 400 or response.status_code in _LIVE_STATUS_CODES:
        return "active"

    return "offline"


def check_briefing_health(
    briefing: CuratedBriefing,
    client: httpx.Client,
    *,
    now: datetime | None = None,
) -> CuratedBriefing:
    """Check the primary tool URL for a CuratedBriefing and stamp health metadata."""
    checked_at = _resolve_utc_now(now)
    target_url = briefing.tool_url or briefing.source_url
    url_status = check_url_health(target_url, client)
    status = classify_health_status(
        url_status,
        briefing.published_at,
        now=checked_at,
    )
    return replace(
        briefing,
        health_status=status,
        last_checked_at=checked_at,
    )


def verify_briefings_health(
    briefings: list[CuratedBriefing],
    *,
    client: httpx.Client | None = None,
    now: datetime | None = None,
) -> list[CuratedBriefing]:
    """Verify reachability for a batch of curated briefings."""
    if not briefings:
        return []

    if client is not None:
        return [check_briefing_health(b, client, now=now) for b in briefings]

    with httpx.Client(
        follow_redirects=True,
        timeout=HEALTH_CHECK_TIMEOUT,
        headers={"User-Agent": USER_AGENT},
    ) as shared_client:
        return [check_briefing_health(b, shared_client, now=now) for b in briefings]


def recheck_existing_records(
    records: list[dict[str, object]],
    *,
    client: httpx.Client | None = None,
    now: datetime | None = None,
) -> list[tuple[str, str, datetime]]:
    """Re-verify stored public.updates rows and return (id, health_status, checked_at)."""
    if not records:
        return []

    checked_at = _resolve_utc_now(now)

    def _run(http_client: httpx.Client) -> list[tuple[str, str, datetime]]:
        results: list[tuple[str, str, datetime]] = []
        for row in records:
            record_id = row.get("id")
            if not isinstance(record_id, str) or not record_id.strip():
                continue
            tool_url = row.get("tool_url")
            source_url = row.get("source_url")
            target = (
                tool_url
                if isinstance(tool_url, str) and tool_url.strip()
                else (source_url if isinstance(source_url, str) else "")
            )
            url_status = check_url_health(target, http_client)
            published_raw = row.get("published_at")
            published_val = (
                published_raw
                if isinstance(published_raw, (str, datetime))
                else None
            )
            status = classify_health_status(
                url_status,
                published_val,
                now=checked_at,
            )
            results.append((record_id, status, checked_at))
        return results

    if client is not None:
        return _run(client)

    with httpx.Client(
        follow_redirects=True,
        timeout=HEALTH_CHECK_TIMEOUT,
        headers={"User-Agent": USER_AGENT},
    ) as shared_client:
        return _run(shared_client)
