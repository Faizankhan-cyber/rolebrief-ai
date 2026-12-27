# RoleBrief v2

Daily AI tool launches, open-source drops, and major feature releases filtered by engineering role — with anti-wrapper trust signals, honest pricing tiers, and verified benchmark previews.

**Live Application:** [https://rolebrief-ai.vercel.app](https://rolebrief-ai.vercel.app)

---

## Core Features (v2)

- **Three Focused Launch Streams & Six Roles:** Switch across `Developer Tools & APIs`, `AI Agents`, and `Study & Productivity` with live stream counts, paired with role filtering (`Cloud Engineer`, `Security Analyst`, `Software Developer`, `Data / AI Engineer`, `Product Manager`, `Student`) and inline default-role persistence.
- **Anti-Wrapper Trust Signals & Live Stats:** Every launch displays pricing (`Free`, `Free API Tier`, `Open Source`, `Freemium`, `Paid`), architecture (`Native Model`, `Open Source`, `API Wrapper`), underlying model, BYOK/Local badges, and reachability health status — paired with a one-click `FeedStatsBar` and instant toggles (`Hide API Wrappers`, `BYOK Supported`, `Runs Locally`, `Has Benchmark`, `Active Only`).
- **Sorting, Pagination, Dedicated Tool Pages & Side-by-Side Comparison:** Sort by `Newest Launches`, `Most Upvoted`, or `Free & Open Source First`, browse older launches with `LoadMoreControls`, click any badge to filter or clear individual filters via `ActiveFilterChips`, inspect full technical profiles at `/tools/[id]`, and compare up to 3 launches side-by-side.
- **Verified Benchmarks, Upvotes, Community Submissions & Saved Stack Export:** Expand verifiable prompt/output previews, copy 2-minute quickstarts in one click, submit new AI launches via `SubmitToolModal` (shortcut `n`) backed by RLS-protected `public.tool_submissions`, upvote launches, and export your Saved Stack to **Markdown** or **JSON**.
- **Keyboard Shortcuts & Filtered Feed Export:** Navigate streams (`1`–`4`), search (`/`), Saved Stack (`s`), Submit Tool (`n`), and help (`?`) via keyboard shortcuts, or subscribe/copy filtered RSS 2.0 and JSON feeds right from the dashboard (`FeedSubscribeMenu` → `/api/feed`).
- **Resilient v2 Launch Pipeline:** Python 3.12 ingestion pipeline pulls from Product Hunt, Show HN (Algolia API), GitHub Trending, and Reddit maker communities, drops non-AI noise via a pre-LLM relevance filter, runs Gemini with per-request HTTP timeouts, 503/429 exponential backoff, and fallback model switching, incrementally upserts in batches, and refreshes tool URL health & `stale_90d` status (`--check-health` and `--recheck-existing`).

---

## Architecture

```text
GitHub Actions (daily cron 02:00 UTC)
        │
        ▼
Python 3.12 Launch Pipeline (pipeline/)
  ├── Product Hunt, Show HN API, GitHub Trending, Reddit maker RSS
  ├── Pre-LLM AI/Tool Relevance Filter + URL Deduplication
  ├── Gemini v2 Gatekeeper (timeout, 503/429 retry, fallback model)
  └── Incremental Batch Upserts + URL Health / stale_90d Rechecker
        │  idempotent PostgREST upsert (SUPABASE_SECRET_KEY)
        ▼
Supabase Postgres + Row Level Security
  ├── public.updates           (v2 tool launches, trust signals, health, benchmarks)
  ├── public.profiles          (user default role preferences)
  ├── public.bookmarks         (per-user saved AI tool stack)
  ├── public.upvotes           (community upvotes)
  └── public.tool_submissions  (community-submitted launch review queue)
        ▲
        │  SSR + Server Actions + /api/feed (@supabase/ssr)
Next.js 16 App Router on Vercel (src/)
        ▲
        │  HTTPS + GitHub OAuth
Authenticated & Interactive Preview Users
```

### Database Tables

| Table | Purpose | Access Pattern |
|---|---|---|
| `public.profiles` | Stores each user's `id` (`auth.users` FK), default `role`, and `updated_at`. | Authenticated users can `SELECT`, `INSERT`, and `UPDATE` only their own row. |
| `public.updates` | Stores v2 AI tool launches (`title`, `tagline`, `summary`, `why_it_matters`, `action_item`, `source_name`, `source_url` unique, `tool_url`, `repo_url`, `roles`, `stream`, `pricing_tier`, `tool_category`, `launch_type`, `architecture_type`, `underlying_model`, `supports_byok`, `supports_local`, `health_status`, `last_checked_at`, `benchmark_prompt`, `benchmark_output`). | Read-only (`SELECT`) for authenticated users; written exclusively by the backend Python pipeline. |
| `public.bookmarks` | Maps `(user_id, update_id)` unique pairs with `created_at`, indexed on `(user_id, created_at desc)`. | Authenticated users can `SELECT`, `INSERT`, and `DELETE` only their own rows. |
| `public.upvotes` | Stores community votes (`unique (user_id, update_id)`). | Authenticated `SELECT` for vote counts; per-user `(select auth.uid()) = user_id` for `INSERT` and `DELETE`. |
| `public.tool_submissions` | Stores community-submitted AI tool launch proposals (`status`: `pending` / `approved` / `rejected`). | Authenticated users can `SELECT` their own rows and `INSERT` with `status = 'pending'` only. |

---

## Security & Hardening

- **Least-Privilege Row Level Security (RLS):** RLS is enabled across `public.profiles`, `public.updates`, `public.bookmarks`, `public.upvotes`, and `public.tool_submissions` with explicit `REVOKE ALL FROM anon, authenticated` followed by minimal table grants.
- **Strict Secret Isolation:** Only `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` are exposed to the Next.js app. High-privilege credentials (`GEMINI_API_KEY` and `SUPABASE_SECRET_KEY`) live strictly in untracked `.env.local` files or GitHub Actions Repository Secrets.
- **Input Validation & Authenticated API:** Server Actions validate role slugs against `SUPPORTED_ROLES`, tool IDs against UUID patterns, and submitted URLs against strict `http:`/`https:` checks. `/api/feed` enforces authenticated Supabase sessions and returns `Cache-Control: private, no-store`.
- **Production HTTP Security Headers:** `next.config.ts` disables `X-Powered-By` and applies `Strict-Transport-Security`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, and `Permissions-Policy`.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend & Full-Stack App | Next.js 16 (App Router, Cache Components / PPR, Server Actions), React 19, TypeScript 5 |
| Styling | Tailwind CSS 4 |
| Auth & Database | Supabase (PostgreSQL, Row Level Security, GitHub OAuth via `@supabase/ssr`) |
| Ingestion & AI Curation | Python 3.12, `httpx`, `feedparser`, Google Gemini API (`google-genai` structured outputs) |
| Testing & CI/CD | Native Node TypeScript test runner (`npm test`), Python `pytest`, GitHub Actions (`ci.yml`, `pipeline-ci.yml`, `daily-briefing.yml`) |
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
| `GEMINI_API_KEY` | Python Pipeline | Google AI Studio API key (backend-only) |
| `GEMINI_MODEL` | Python Pipeline | Primary Gemini model ID (defaults to `gemini-3.8-flash`) |
| `GEMINI_FALLBACK_MODEL` | Python Pipeline | Optional fallback model on transient 503/429 outages (defaults to `gemini-2.5-flash`) |
| `SUPABASE_URL` | Python Pipeline | Supabase project URL for PostgREST upserts |
| `SUPABASE_SECRET_KEY` | Python Pipeline | Supabase secret/service key (never expose to client) |

### 3. Apply Supabase Schema & Migrations

Run [`supabase/schema.sql`](supabase/schema.sql) (or incremental migrations in `supabase/migrations/`) in the Supabase SQL Editor. Optional local sample tools are available in [`supabase/seed_v2_tools.sql`](supabase/seed_v2_tools.sql).

### 4. Start & Verify the Next.js App

```bash
npm run dev
```

Verification checks:

```bash
npx next typegen && npx tsc --noEmit
npm run lint
npm test
npm run build
```

### 5. Run the Python Launch Pipeline (Optional)

See [`pipeline/README.md`](pipeline/README.md) for virtual environment setup, `--dry-run` previews, `--check-health` verification, and running the offline `pytest` suite (`python -m pytest pipeline/tests -v`).
