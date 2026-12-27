from datetime import datetime, timezone
import logging
import os
from types import TracebackType

import httpx

from pipeline.models import CuratedBriefing

logger = logging.getLogger(__name__)

REQUEST_TIMEOUT = 15.0


def _to_utc_iso(value: datetime) -> str:
    if value.tzinfo is None:
        return value.replace(tzinfo=timezone.utc).isoformat()
    return value.astimezone(timezone.utc).isoformat()


def briefing_to_row(briefing: CuratedBriefing) -> dict[str, object]:
    """Convert a CuratedBriefing into a public.updates v2 row payload."""
    return {
        "title": briefing.title,
        "source_name": briefing.source_name,
        "source_url": briefing.source_url,
        "published_at": _to_utc_iso(briefing.published_at),
        "roles": list(briefing.roles),
        "summary": briefing.summary,
        "why_it_matters": briefing.why_it_matters,
        "action_item": briefing.action_item,
        "tool_url": briefing.tool_url,
        "pricing_tier": briefing.pricing_tier,
        "tool_category": briefing.tool_category,
        "launch_type": briefing.launch_type,
        "tagline": briefing.tagline,
        "stream": briefing.stream,
        "architecture_type": briefing.architecture_type,
        "underlying_model": briefing.underlying_model,
        "supports_byok": briefing.supports_byok,
        "supports_local": briefing.supports_local,
        "health_status": briefing.health_status,
        "last_checked_at": (
            _to_utc_iso(briefing.last_checked_at)
            if briefing.last_checked_at is not None
            else None
        ),
        "repo_url": briefing.repo_url,
        "benchmark_prompt": briefing.benchmark_prompt,
        "benchmark_output": briefing.benchmark_output,
    }


def _build_headers(secret_key: str) -> dict[str, str]:
    headers = {
        "apikey": secret_key,
        "Content-Type": "application/json",
    }
    if secret_key.startswith("eyJ"):
        headers["Authorization"] = f"Bearer {secret_key}"
    return headers


class SupabaseStorage:
    """Lightweight PostgREST storage client for RoleBrief's public.updates table."""

    def __init__(
        self,
        supabase_url: str,
        secret_key: str,
        *,
        client: httpx.Client | None = None,
    ) -> None:
        cleaned_url = supabase_url.strip().rstrip("/")
        cleaned_key = secret_key.strip()
        if not cleaned_url:
            raise ValueError("supabase_url must be a non-empty URL.")
        if not cleaned_key:
            raise ValueError("secret_key must be a non-empty key.")

        self.supabase_url = cleaned_url
        self.secret_key = cleaned_key
        self._headers = _build_headers(cleaned_key)
        self._updates_url = f"{self.supabase_url}/rest/v1/updates"

        if client is not None:
            self._client = client
            self._owns_client = False
        else:
            self._client = httpx.Client(
                timeout=REQUEST_TIMEOUT,
                headers=self._headers,
            )
            self._owns_client = True

    @classmethod
    def from_env(
        cls,
        *,
        client: httpx.Client | None = None,
    ) -> "SupabaseStorage":
        """Build a SupabaseStorage client from SUPABASE_URL and SUPABASE_SECRET_KEY."""
        supabase_url = os.environ.get("SUPABASE_URL", "").strip().rstrip("/")
        secret_key = os.environ.get("SUPABASE_SECRET_KEY", "").strip()

        missing = [
            name
            for name, value in (
                ("SUPABASE_URL", supabase_url),
                ("SUPABASE_SECRET_KEY", secret_key),
            )
            if not value
        ]
        if missing:
            raise ValueError(
                f"Missing required Supabase environment variable(s): {', '.join(missing)}"
            )

        return cls(supabase_url, secret_key, client=client)

    def close(self) -> None:
        if self._owns_client:
            self._client.close()

    def __enter__(self) -> "SupabaseStorage":
        return self

    def __exit__(
        self,
        exc_type: type[BaseException] | None,
        exc_val: BaseException | None,
        exc_tb: TracebackType | None,
    ) -> None:
        self.close()

    def get_existing_urls(self, *, limit: int = 1000) -> set[str]:
        """Fetch existing source_url values from public.updates to avoid re-processing."""
        response = self._client.get(
            self._updates_url,
            params={
                "select": "source_url",
                "order": "published_at.desc",
                "limit": str(limit),
            },
            headers=self._headers,
        )
        response.raise_for_status()

        rows = response.json()
        return {
            row["source_url"]
            for row in rows
            if isinstance(row, dict) and isinstance(row.get("source_url"), str)
        }

    def upsert_briefings(self, briefings: list[CuratedBriefing]) -> int:
        """Idempotently upsert CuratedBriefing records into public.updates."""
        if not briefings:
            return 0

        payload = [briefing_to_row(briefing) for briefing in briefings]
        headers = {
            **self._headers,
            "Prefer": "resolution=merge-duplicates,return=representation",
        }

        response = self._client.post(
            self._updates_url,
            params={"on_conflict": "source_url"},
            headers=headers,
            json=payload,
        )
        response.raise_for_status()

        count = len(briefings)
        if response.content:
            data = response.json()
            if isinstance(data, list):
                count = len(data)

        logger.info("Upserted %d briefings into public.updates", count)
        return count

    def get_records_for_health_check(self, *, limit: int = 25) -> list[dict[str, object]]:
        """Fetch stored updates ordered by oldest/unchecked last_checked_at."""
        response = self._client.get(
            self._updates_url,
            params={
                "select": "id,source_url,tool_url,published_at,health_status,last_checked_at",
                "order": "last_checked_at.asc.nullsfirst,published_at.desc",
                "limit": str(max(1, limit)),
            },
            headers=self._headers,
        )
        response.raise_for_status()
        rows = response.json()
        return [row for row in rows if isinstance(row, dict)]

    def update_health_status(
        self,
        record_id: str,
        health_status: str,
        last_checked_at: datetime,
    ) -> None:
        """Patch health_status and last_checked_at on a single public.updates row."""
        response = self._client.patch(
            self._updates_url,
            params={"id": f"eq.{record_id}"},
            headers={**self._headers, "Prefer": "return=minimal"},
            json={
                "health_status": health_status,
                "last_checked_at": _to_utc_iso(last_checked_at),
            },
        )
        response.raise_for_status()
