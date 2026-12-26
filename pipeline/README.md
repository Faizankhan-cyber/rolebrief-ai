# RoleBrief v2 Launch Ingestion Pipeline

Python 3.12 pipeline that fetches AI tool launch feeds (Product Hunt, Show HN Algolia API, GitHub Trending, Reddit maker feeds, and AI release blogs), filters and deduplicates candidates, gatekeeps and analyzes launches with Gemini structured output, optionally verifies tool URL health, and upserts curated launches into Supabase (`public.updates`).

## Architecture & Data Flow

```text
pipeline/sources.json
   │
   ▼
fetcher.py       (RSS/Atom + Algolia Show HN API, GitHub repo URL extraction)
   │
   ▼
storage.py       (GET existing source_url values from public.updates)
   │
   ▼
filters.py       (canonicalize URLs, 48h recency cutoff, dedupe, per-source cap)
   │
   ▼
summarizer.py    (Gemini v2 strict launch gatekeeper + structured tool metadata)
   │
   ▼
health.py        (optional --check-health HTTP reachability check & timestamp)
   │
   ▼
storage.py       (idempotent PostgREST upsert to public.updates on source_url)
```

## Module Overview

| Path | Responsibility |
|---|---|
| `pipeline/models.py` | v2 metadata constants (`PRICING_TIERS`, `TOOL_CATEGORIES`, `LAUNCH_TYPES`, `TOOL_STREAMS`, `ARCHITECTURE_TYPES`, `HEALTH_STATUSES`), normalizers, `FeedSource`, `RawArticle`, `CuratedBriefing`, and `load_sources()` |
| `pipeline/sources.json` | Enabled v2 launch sources (Product Hunt, Show HN, GitHub Trending, r/LocalLLaMA, r/SideProject, Hugging Face, GitHub Changelog, OpenAI & Google AI releases) |
| `pipeline/fetcher.py` | RSS/Atom and Algolia Show HN API fetching, HTML stripping, UTC date parsing, and GitHub repo URL extraction |
| `pipeline/filters.py` | URL canonicalization, recency window (`48h`), batch/DB deduplication, and per-source capping |
| `pipeline/summarizer.py` | Gemini strict launch gatekeeper (`is_tool_launch`), structured v2 tool analyst (`BriefingLLMOutput`), enum normalization, and request pacing |
| `pipeline/health.py` | Lightweight HEAD/GET tool URL reachability verifier (`active` / `offline` / `unknown`) with UTC `last_checked_at` stamping |
| `pipeline/storage.py` | `SupabaseStorage` PostgREST client (`get_existing_urls`, `upsert_briefings`, full v2 `briefing_to_row`) |
| `pipeline/main.py` | CLI entry point (`--dry-run`, `--check-health`, `--json`, `--limit`, `--delay-seconds`, `--verbose`) |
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
SUPABASE_URL=https://your-project-ref.supabase.co
SUPABASE_SECRET_KEY=sb_secret_...
```

Common commands:

```bash
# Preview filtered launch candidates without calling Gemini or Supabase
python -m pipeline.main --dry-run

# Preview up to 5 filtered candidates as JSON
python -m pipeline.main --dry-run --json --limit 5

# Run live ingestion with Gemini gatekeeper, health checks, and Supabase upsert
python -m pipeline.main --limit 10 --check-health

# Run the offline unit test suite
python -m pytest pipeline/tests -v
```

## Automation (GitHub Actions)

- **`.github/workflows/pipeline-ci.yml`**: Runs `python -m pytest pipeline/tests -v` on pushes and pull requests to `main` touching `pipeline/**` or the workflow itself (plus `workflow_dispatch`).
- **`.github/workflows/daily-briefing.yml`**: Runs the live pipeline daily at **02:00 UTC (7:30 AM IST)** (`cron: "0 2 * * *"`), and supports manual `workflow_dispatch` runs with `limit` (default `"20"`) and `dry_run` (default `false`) inputs.
