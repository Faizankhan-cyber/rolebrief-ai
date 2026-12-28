# RoleBrief v2 Launch Ingestion Pipeline

Python 3.12 pipeline that fetches AI tool launch feeds (Product Hunt, Show HN Algolia API, GitHub Repositories Search API, GitHub Trending, Reddit maker feeds, and AI release feeds), filters and deduplicates candidates across URLs and titles, gatekeeps and analyzes launches with Gemini structured output, verifies tool URL health and 90-day staleness, and upserts curated launches into Supabase (`public.updates`).

## Architecture & Data Flow

```text
pipeline/sources.json
   │
   ▼
fetcher.py       (RSS/Atom, Algolia Show HN API, GitHub Search API, repo URL extraction)
   │
   ▼
storage.py       (GET existing source_url values from public.updates)
   │
   ▼
filters.py       (48h recency, AI/tool relevance, URL canonicalization, URL + title dedup, source cap)
   │
   ▼
summarizer.py    (Gemini v2 strict launch gatekeeper + structured tool metadata)
   │
   ▼
health.py        (--check-health reachability & --recheck-existing stale_90d / offline monitor)
   │
   ▼
storage.py       (incremental batch PostgREST upsert to public.updates on source_url)
```

## Module Overview

| Path | Responsibility |
|---|---|
| `pipeline/models.py` | v2 metadata constants (`PRICING_TIERS`, `TOOL_CATEGORIES`, `LAUNCH_TYPES`, `TOOL_STREAMS`, `ARCHITECTURE_TYPES`, `HEALTH_STATUSES`, `SOURCE_TYPES`), normalizers, `FeedSource`, `RawArticle`, `CuratedBriefing`, and `load_sources()` |
| `pipeline/sources.json` | Enabled v2 launch sources (Product Hunt, Show HN, GitHub AI Repos, GitHub Trending, `r/LocalLLaMA`, `r/SideProject`, `r/webdev`, `r/ArtificialInteligence`, Hugging Face, GitHub Changelog, OpenAI & Google AI releases) |
| `pipeline/fetcher.py` | RSS/Atom, Algolia Show HN (`Show HN:` prefix cleanup + `min_points` filtering), and GitHub Repositories Search API (optional `GITHUB_TOKEN`, archived skipping, homepage/repo resolution) |
| `pipeline/filters.py` | URL canonicalization, 48h recency cutoff, pre-LLM AI/tool relevance filter, cross-source URL + normalized-title deduplication (keeping highest-signal candidates by `points_or_stars`), and per-source capping |
| `pipeline/summarizer.py` | Gemini strict launch gatekeeper (`is_tool_launch`), structured v2 tool analyst (`BriefingLLMOutput`), per-request timeout, 503/429 exponential backoff, and fallback model |
| `pipeline/health.py` | Lightweight HEAD/GET tool URL reachability and 90-day staleness verifier (`active` / `stale_90d` / `offline` / `unknown`) plus `recheck_existing_records()` |
| `pipeline/storage.py` | `SupabaseStorage` PostgREST client (`get_existing_urls`, `upsert_briefings`, `get_records_for_health_check`, `update_health_status`) |
| `pipeline/main.py` | CLI entry point with incremental batch upserts (`--batch-size`, `--timeout-seconds`, `--fallback-model`, `--no-relevance-filter`, `--check-health`, `--recheck-existing`, `--recheck-limit`, `--dry-run` / `--dry-run-fetch`, `--json`) |
| `pipeline/tests/` | Offline `pytest` unit test suite (`test_models`, `test_fetcher`, `test_filters`, `test_summarizer`, `test_health`, `test_storage`, `test_main`) |

## Local Setup & Commands

Create a Python 3.12 virtual environment and install dependencies from the repository root:

```bash
python -m venv .venv
# Windows PowerShell: .venv\Scripts\Activate.ps1
# macOS / Linux:      source .venv/bin/activate
pip install -r pipeline/requirements.txt
```

Add the backend pipeline variables to `.env.local` (see `.env.example`):

```env
GEMINI_API_KEY=...
GEMINI_MODEL=gemini-3.8-flash
GEMINI_FALLBACK_MODEL=gemini-2.5-flash
SUPABASE_URL=https://your-project-ref.supabase.co
SUPABASE_SECRET_KEY=sb_secret_...
# Optional: raises GitHub Repositories Search API rate limit
GITHUB_TOKEN=
```

Common commands:

```bash
# Preview fetched & deduplicated launch candidates without calling Gemini or Supabase
python -m pipeline.main --dry-run-fetch

# Preview up to 5 filtered candidates as JSON
python -m pipeline.main --dry-run-fetch --json --limit 5

# Run live ingestion with Gemini gatekeeper, health checks, existing rechecks, and incremental batch upserts
python -m pipeline.main --limit 20 --check-health --recheck-existing --batch-size 5

# Run the offline unit test suite
python -m pytest pipeline/tests -v
```

## Automation (GitHub Actions)

- **`.github/workflows/pipeline-ci.yml`**: Runs `python -m pytest pipeline/tests -v` on pushes and pull requests to `main` touching `pipeline/**` or the workflow itself (plus `workflow_dispatch`).
- **`.github/workflows/daily-briefing.yml`**: Runs the live launch pipeline and dead-tool health monitor daily at **02:00 UTC (7:30 AM IST)** (`cron: "0 2 * * *"`) with a 25-minute timeout, `--check-health`, `--recheck-existing --recheck-limit 20`, `--batch-size 5`, and `GEMINI_FALLBACK_MODEL=gemini-2.5-flash`.
