# RoleBrief Ingestion Pipeline

Python 3.12 pipeline that fetches RSS/Atom feeds, filters and deduplicates articles, summarizes and role-tags them with Gemini, and upserts curated briefings into Supabase (`public.updates`).

## Architecture & Data Flow

```text
pipeline/sources.json
   │
   ▼
fetcher.py       (httpx Client + feedparser, per-feed error isolation)
   │
   ▼
storage.py       (GET existing source_url values from public.updates)
   │
   ▼
filters.py       (canonicalize URLs, 48h recency cutoff, dedupe, per-source cap)
   │
   ▼
summarizer.py    (Gemini structured JSON output + SUPPORTED_ROLES validation)
   │
   ▼
storage.py       (idempotent PostgREST upsert to public.updates on source_url)
```

## Module Overview

| Path | Responsibility |
|---|---|
| `pipeline/models.py` | `FeedSource`, `RawArticle`, `CuratedBriefing`, `SUPPORTED_ROLES`, and `load_sources()` |
| `pipeline/sources.json` | Enabled RSS/Atom feed definitions across AI, cloud, security, and engineering |
| `pipeline/fetcher.py` | Reusable `httpx.Client` fetching, HTML stripping, UTC date parsing, and entry normalization |
| `pipeline/filters.py` | URL canonicalization, recency window (`48h`), batch/DB deduplication, and per-source capping |
| `pipeline/summarizer.py` | `google-genai` structured output (`BriefingLLMOutput`), role validation, and request pacing |
| `pipeline/storage.py` | `SupabaseStorage` PostgREST client (`get_existing_urls`, `upsert_briefings`) |
| `pipeline/main.py` | CLI entry point (`--dry-run`, `--json`, `--limit`, `--delay-seconds`, `--verbose`) |
| `pipeline/tests/` | Offline `pytest` unit test suite using `httpx.MockTransport` and `unittest.mock` |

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
# Preview filtered articles without calling Gemini or Supabase
python -m pipeline.main --dry-run

# Preview up to 5 filtered articles as JSON
python -m pipeline.main --dry-run --json --limit 5

# Run live ingestion, summarization, and Supabase upsert for up to 5 new articles
python -m pipeline.main --limit 5

# Run the offline unit test suite
python -m pytest pipeline/tests -v
```

## Automation (GitHub Actions)

- **`.github/workflows/pipeline-ci.yml`**: Runs `python -m pytest pipeline/tests -v` on pushes and pull requests to `main` touching `pipeline/**` or the workflow itself (plus `workflow_dispatch`).
- **`.github/workflows/daily-briefing.yml`**: Runs the live pipeline daily at **02:00 UTC (7:30 AM IST)** (`cron: "0 2 * * *"`), and supports manual `workflow_dispatch` runs with `limit` (default `"20"`) and `dry_run` (default `false`) inputs.

Required GitHub Actions repository secrets for `daily-briefing.yml`:
- `GEMINI_API_KEY`
- `SUPABASE_URL`
- `SUPABASE_SECRET_KEY`
