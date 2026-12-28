# RoleBrief v2

Daily AI tool launches, open-source drops, and major feature releases filtered by engineering role — with Wrapper vs. Native trust signals, honest pricing tiers, side-by-side output previews, and automated dead-tool monitoring.

**Live Application:** [https://rolebrief-ai-project.vercel.app](https://rolebrief-ai-project.vercel.app)

---

## Core v2 Features

- **Date-Grouped Launch Feed, Three Streams & Six Roles:** Browse launches grouped into `Launched Today`, `This Week`, and `Earlier` across `Developer Tools & APIs`, `AI Agents`, and `Study & Productivity`, paired with role filtering (`Cloud Engineer`, `Security Analyst`, `Software Developer`, `Data / AI Engineer`, `Product Manager`, `Student`) and persistent default roles.
- **Anti-Wrapper Trust Signals & Multi-Filtering:** Every launch displays pricing (`Free`, `Free API Tier`, `Open Source`, `Freemium`, `Paid`), architecture (`Native Model`, `Open Source`, `API Wrapper`), underlying model, `BYOK` / `Local` badges, and link health status — paired with a one-click `FeedStatsBar`, `ActiveFilterChips`, simultaneous Stream/Pricing/Category/Launch/Source selectors, and instant toggles (`Hide API Wrappers`, `BYOK Supported`, `Runs Locally`, `Has Benchmark`, `Active Only`) synced across both `Launches` and `Saved` tabs.
- **Side-by-Side Output Previews, Comparison & Dedicated Tool Pages:** Inspect standardized benchmark prompts and verified outputs inside each card, copy 2-minute quickstarts in one click, inspect full technical profiles at `/tools/[id]`, and compare up to 3 tools side-by-side (`ToolCompareProvider`).
- **Community Upvotes, Tool Submissions & Saved Stack Export:** Upvote launches with React `useOptimistic` counters (`public.upvotes`), bookmark tools into your personal stack (`public.bookmarks`), submit new AI tool launches via `SubmitToolModal` (shortcut `n`, backed by `public.tool_submissions`), and export your Saved Stack to **Markdown** or **JSON**.
- **Keyboard Shortcuts & Filtered Feed API:** Navigate streams (`1`–`4`), search (`/`), Saved Stack (`s`), Submit Tool (`n`), and help (`?`) via keyboard shortcuts, or subscribe to filtered JSON and RSS 2.0 feeds from `FeedSubscribeMenu` (`/api/feed`).
- **Automated Launch Pipeline & Dead Tool Monitor:** Python 3.12 ingestion pipeline pulls from Product Hunt, Show HN (Algolia API), GitHub AI Repos (GitHub Repositories Search API), GitHub Trending, and Reddit maker feeds (`r/LocalLLaMA`, `r/SideProject`, `r/webdev`, `r/ArtificialInteligence`), applies cross-source URL + title deduplication and pre-LLM relevance filtering, gatekeeps launches via Gemini structured output (with timeout, 503/429 backoff, and fallback model), incrementally upserts in batches, and runs automated URL reachability + 90-day staleness checks (`pipeline/health.py`).

---

## End-to-End Architecture

```text
GitHub Actions (daily-briefing.yml — cron 02:00 UTC + workflow_dispatch)
        │
        ▼
Python 3.12 Launch Pipeline (pipeline/)
  ├── Sources: Product Hunt, Show HN API, GitHub Search API, GitHub Trending, Reddit RSS
  ├── Filters: 48h recency, AI/tool relevance, URL canonicalization, cross-source title dedup
  ├── Analyst: Gemini strict launch gatekeeper (timeout, 503/429 retry, fallback model)
  └── Monitor: pipeline/health.py (--check-health + --recheck-existing stale_90d / offline)
        │  idempotent PostgREST upsert (SUPABASE_SECRET_KEY)
        ▼
Supabase PostgreSQL + Row Level Security
  ├── public.updates           (v2 tool launches, trust signals, health, benchmarks)
  ├── public.profiles          (user default role preferences)
  ├── public.bookmarks         (per-user saved AI tool stack)
  ├── public.upvotes           (community tool upvotes)
  └── public.tool_submissions  (community launch submission queue)
        ▲
        │  SSR + Server Actions + /api/feed (@supabase/ssr)
Next.js 16 App Router on Vercel (src/)
        ▲
        │  HTTPS + GitHub OAuth
Authenticated Workspace & Interactive Guest Preview
```

### Supabase Tables

| Table | Purpose | Access Pattern (RLS) |
|---|---|---|
| `public.profiles` | Stores each user's `id` (`auth.users` FK), default `role`, and `updated_at`. | Authenticated users can `SELECT`, `INSERT`, and `UPDATE` only their own row (`(select auth.uid()) = id`). |
| `public.updates` | Stores v2 AI tool launches (`title`, `tagline`, `summary`, `why_it_matters`, `action_item`, `source_name`, `source_url` unique, `tool_url`, `repo_url`, `roles`, `stream`, `pricing_tier`, `tool_category`, `launch_type`, `architecture_type`, `underlying_model`, `supports_byok`, `supports_local`, `health_status`, `last_checked_at`, `benchmark_prompt`, `benchmark_output`). | Read-only (`SELECT`) for authenticated users; written exclusively by the backend Python pipeline via service/secret key. |
| `public.bookmarks` | Maps `(user_id, update_id)` unique pairs with `created_at`, indexed on `(user_id, created_at desc)`. | Authenticated users can `SELECT`, `INSERT`, and `DELETE` only their own rows. |
| `public.upvotes` | Stores community tool votes (`unique (user_id, update_id)`). | Authenticated `SELECT` for count aggregation; per-user `(select auth.uid()) = user_id` for `INSERT` and `DELETE`. |
| `public.tool_submissions` | Stores community-submitted AI tool launch proposals (`status`: `pending` / `approved` / `rejected`). | Authenticated users can `SELECT` their own rows and `INSERT` with `status = 'pending'` only. |

---

## Security & RLS Hardening

- **Least-Privilege RLS:** Enabled across `public.profiles`, `public.updates`, `public.bookmarks`, `public.upvotes`, and `public.tool_submissions` with explicit `REVOKE ALL FROM anon, authenticated` followed by minimal grants.
- **Strict Secret Isolation:** Only `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, and optional `NEXT_PUBLIC_SITE_URL` are referenced in `src/`. Backend credentials (`GEMINI_API_KEY`, `SUPABASE_SECRET_KEY`, optional `GITHUB_TOKEN`) stay strictly inside untracked `.env.local` files or GitHub Actions Repository Secrets.
- **Input Validation & Authenticated API:** Server Actions validate role slugs against `SUPPORTED_ROLES`, tool IDs against UUID regexes, and submitted URLs against `http:`/`https:` checks. `/api/feed` enforces authenticated sessions and returns `Cache-Control: private, no-store`.
- **HTTP Security Headers:** `next.config.ts` sets `poweredByHeader: false` and enforces `Strict-Transport-Security`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, and `Permissions-Policy`.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend & Full-Stack App | Next.js 16 (App Router, Cache Components / PPR, Server Actions), React 19, TypeScript 5 |
| Styling | Tailwind CSS 4 |
| Auth & Database | Supabase (PostgreSQL, Row Level Security, GitHub OAuth via `@supabase/ssr`) |
| Ingestion & AI Curation | Python 3.12, `httpx`, `feedparser`, Google Gemini API (`google-genai` structured outputs) |
| Testing & CI/CD | Node TypeScript test runner (`npm test`), Python `pytest`, GitHub Actions (`ci.yml`, `pipeline-ci.yml`, `daily-briefing.yml`) |
| Hosting | Vercel |

---

## Local Setup

### Prerequisites

- Node.js 22+ (Node.js 24 used in CI) and `npm`
- Python 3.12+ (for running or testing the ingestion pipeline locally)
- A Supabase project with GitHub OAuth configured (`/auth/callback` redirect URL)

### 1. Clone & Install Frontend Dependencies

```bash
git clone https://github.com/Faizankhan-cyber/rolebrief-ai.git
cd rolebrief-ai
npm ci
```

### 2. Configure Environment Variables

Copy `.env.example` to `.env.local` and fill in your credentials:

```bash
cp .env.example .env.local
```

| Variable | Scope | Description |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Next.js App | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Next.js App | Supabase publishable (anon) key |
| `NEXT_PUBLIC_SITE_URL` | Next.js App | Optional canonical deployment URL (defaults to `https://rolebrief-ai-project.vercel.app`) |
| `GEMINI_API_KEY` | Python Pipeline | Google AI Studio API key (backend-only) |
| `GEMINI_MODEL` | Python Pipeline | Primary Gemini model ID (defaults to `gemini-3.8-flash`) |
| `GEMINI_FALLBACK_MODEL` | Python Pipeline | Optional fallback model on transient 503/429 outages (defaults to `gemini-2.5-flash`) |
| `SUPABASE_URL` | Python Pipeline | Supabase project URL for PostgREST upserts |
| `SUPABASE_SECRET_KEY` | Python Pipeline | Supabase secret/service key (never expose to client) |
| `GITHUB_TOKEN` | Python Pipeline | Optional GitHub token for higher GitHub Search API rate limits |

### 3. Apply Supabase Schema & Optional Local Seed

Run [`supabase/schema.sql`](supabase/schema.sql) (or incremental migrations in `supabase/migrations/`) in the Supabase SQL Editor. Optional local/dev sample tools (including shared benchmark comparison prompts) are available in [`supabase/seed_v2_tools.sql`](supabase/seed_v2_tools.sql).

### 4. Run & Verify the Next.js App

```bash
npm run dev
```

Verification suite:

```bash
npx next typegen && npx tsc --noEmit
npm run lint
npm test
npm run build
```

### 5. Run the Python Launch Pipeline & Dead Tool Monitor

```bash
python -m venv .venv
# Windows PowerShell: .venv\Scripts\Activate.ps1
# macOS / Linux:      source .venv/bin/activate
pip install -r pipeline/requirements.txt

# Preview fetched & deduplicated candidates without calling Gemini or Supabase
python -m pipeline.main --dry-run-fetch --limit 10

# Run live ingestion + URL health verification + 90-day staleness recheck
python -m pipeline.main --limit 20 --check-health --recheck-existing --batch-size 5

# Run the offline pipeline unit test suite
python -m pytest pipeline/tests -v
```

See [`pipeline/README.md`](pipeline/README.md) for full CLI flags and module documentation.

---

## Repository Structure

```text
.
├── .github/workflows/
│   ├── ci.yml                     # Lint, Node unit tests, and Next.js production build
│   ├── pipeline-ci.yml            # Python 3.12 pytest suite on pipeline changes
│   └── daily-briefing.yml         # Daily scheduled launch ingestion + health monitor
├── pipeline/
│   ├── sources.json               # v2 launch source registry (Product Hunt, Show HN, GitHub, Reddit)
│   ├── models.py                  # v2 enum constants, normalizers, and dataclasses
│   ├── fetcher.py                 # RSS/Atom, Algolia Show HN, and GitHub Search API fetchers
│   ├── filters.py                 # Recency, AI/tool relevance, URL + title dedup, source cap
│   ├── summarizer.py              # Gemini strict launch gatekeeper & structured tool analyst
│   ├── health.py                  # URL reachability & 90-day staleness monitor
│   ├── storage.py                 # Supabase PostgREST upsert & health-check client
│   ├── main.py                    # Pipeline CLI (--dry-run-fetch, --check-health, --recheck-existing)
│   ├── requirements.txt           # Python pipeline dependencies
│   ├── README.md                  # Pipeline module & CLI documentation
│   └── tests/                     # Offline pytest unit test suite
├── src/
│   ├── app/
│   │   ├── api/feed/route.ts      # Authenticated JSON & RSS 2.0 feed export
│   │   ├── auth/callback/         # Supabase GitHub OAuth callback
│   │   ├── dashboard/             # RoleBrief v2 workspace, Server Actions, loading/error states
│   │   ├── login/                 # GitHub OAuth sign-in page
│   │   ├── tools/[id]/            # Dedicated tool detail page + related launches
│   │   ├── layout.tsx             # Root layout, fonts, and v2 OpenGraph/Twitter metadata
│   │   ├── page.tsx               # RoleBrief v2 landing page
│   │   ├── robots.ts & sitemap.ts # SEO metadata routes
│   ├── components/                # BriefingCard, ToolTrustBadges, BenchmarkPreview, StreamTabs,
│   │                              # FeedFilterControls, ActiveFilterChips, UpvoteButton,
│   │                              # ToolCompareProvider, SubmitToolModal, ExportStackButton, etc.
│   └── lib/                       # tool-meta.ts, briefings-utils.ts, updates.ts, bookmarks.ts,
│                                  # upvotes.ts, submissions.ts, roles.ts, __tests__/
└── supabase/
    ├── schema.sql                 # Canonical full schema + RLS policies
    ├── seed_v2_tools.sql          # Optional local/dev v2 sample tool launches
    └── migrations/                # Incremental idempotent SQL migrations
```
