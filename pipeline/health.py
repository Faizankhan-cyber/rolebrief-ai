from dataclasses import replace
from datetime import datetime, timezone
import logging

import httpx

from pipeline.fetcher import USER_AGENT
from pipeline.models import CuratedBriefing

logger = logging.getLogger(__name__)

HEALTH_CHECK_TIMEOUT = 8.0
_LIVE_STATUS_CODES = frozenset({401, 403, 429})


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
    checked_at = (
        now.astimezone(timezone.utc)
        if now is not None and now.tzinfo is not None
        else (now.replace(tzinfo=timezone.utc) if now is not None else datetime.now(timezone.utc))
    )
    target_url = briefing.tool_url or briefing.source_url
    status = check_url_health(target_url, client)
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
