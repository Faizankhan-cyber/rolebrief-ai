# RoleBrief (In Development)

Daily Gemini-curated tech, cloud, and cybersecurity briefings tailored to your engineering role — signal without the noise.

**Live Application:** [https://rolebrief-ai-project.vercel.app](https://rolebrief-ai-project.vercel.app)

---

## Core Features (v1)

- **GitHub OAuth & Role Onboarding:** One-click sign-in via Supabase Auth (GitHub OAuth) with persistent default role selection (`Cloud Engineer`, `Security Analyst`, `Software Developer`, `Data / AI Engineer`, `Product Manager`, `Student`) and an interactive guest preview mode for unauthenticated visitors.
- **Automated Daily RSS + Gemini Pipeline:** Scheduled Python 3.12 ingestion pipeline (`02:00 UTC` / `7:30 AM IST` via GitHub Actions) fetches curated engineering, cloud, AI, and security RSS/Atom feeds, deduplicates against a 48-hour recency window and existing URLs, generates structured summaries (`summary`, `why_it_matters`, `action_item`) and role tags with Gemini, and idempotently upserts to Supabase.
- **Role-Filtered Dashboard Feed (`/dashboard`):** Server-rendered Next.js App Router feed defaulting to the signed-in user's saved role, with URL-synced role filter pills (`?role=...`) and an inline default role switcher backed by Server Actions.
- **Bookmarks & Saved Briefings Tab:** Optimistic client-side bookmark toggling (`Save` / `Saved`) backed by an idempotent Server Action and dedicated `?view=saved` tab with live count badge and role filtering.
- **Instant Keyword & Source Filtering:** URL-synced search (`?q=...`) across titles, summaries, takeaways, action items, and sources, paired with dynamic source filtering (`?source=...`) across both the main feed and Saved Briefings.

---

## Architecture

```text
GitHub Actions (daily cron 02:00 UTC)
        │
        ▼
Python 3.12 RSS + Gemini Pipeline (pipeline/)
        │  idempotent PostgREST upsert (SUPABASE_SECRET_KEY)
        ▼
Supabase Postgres + Row Level Security
  ├── public.updates    (curated briefings + role tags)
  ├── public.profiles   (user default role preferences)
  └── public.bookmarks  (per-user saved briefings)
        ▲
        │  SSR + Server Actions (@supabase/ssr, publishable key + user JWT)
Next.js App Router on Vercel (src/)
        ▲
        │  HTTPS + GitHub OAuth
Authenticated & Preview Users
```

### Database Tables

| Table | Purpose | Access Pattern |
|---|---|---|
| `public.profiles` | Stores each user's `id` (`auth.users` FK), default `role`, and `updated_at`. | Authenticated users can `SELECT`, `INSERT`, and `UPDATE` only their own row. |
| `public.updates` | Stores curated briefings (`title`, `source_name`, `source_url` unique, `published_at`, `roles` GIN-indexed `text[]`, `summary`, `why_it_matters`, `action_item`). | Read-only (`SELECT`) for authenticated users; written exclusively by the backend Python pipeline. |
| `public.bookmarks` | Maps `(user_id, update_id)` unique pairs with `created_at`, indexed on `(user_id, created_at desc)`. | Authenticated users can `SELECT`, `INSERT`, and `DELETE` only their own rows. |

---

## Security & Hardening

- **Least-Privilege Row Level Security (RLS):** RLS is enabled across `public.profiles`, `public.updates`, and `public.bookmarks` with explicit `REVOKE ALL FROM anon, authenticated` followed by minimal table grants. User-owned policies enforce `(select auth.uid()) = id` / `user_id` so users cannot read or mutate another user's profile or bookmarks.
- **Strict Secret Isolation:** Only `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` are exposed to the Next.js app. High-privilege credentials (`GEMINI_API_KEY` and `SUPABASE_SECRET_KEY`) live strictly in local untracked `.env.local` files or GitHub Actions Repository Secrets for the Python ingestion pipeline and are never bundled into client or Edge code.
- **Input Validation & Safe Error Handling:** Server Actions validate role slugs against `SUPPORTED_ROLES` and briefing IDs against strict UUID patterns before querying Supabase. Custom `error.tsx` and `not-found.tsx` boundaries log diagnostics server/console-side without leaking stack traces.
- **Production HTTP Security Headers:** `next.config.ts` disables `X-Powered-By` (`poweredByHeader: false`) and applies `Strict-Transport-Security`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, and a restrictive `Permissions-Policy` across all routes.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend & Full-Stack App | Next.js 16 (App Router, Partial Prerendering, Server Actions), React 19, TypeScript 5 |
| Styling | Tailwind CSS 4 |
| Auth & Database | Supabase (PostgreSQL, Row Level Security, GitHub OAuth via `@supabase/ssr`) |
| Ingestion & AI Curation | Python 3.12, `httpx`, `feedparser`, Google Gemini API (`google-genai` structured outputs) |
| CI/CD & Scheduling | GitHub Actions (`ci.yml`, `pipeline-ci.yml`, `daily-briefing.yml`) |
| Hosting | Vercel |

---

## Local Setup

### Prerequisites

- Node.js 20+ (Node.js 24 used in CI) and `npm`
- Python 3.12+ (for running or testing the ingestion pipeline locally)
- A Supabase project with GitHub OAuth configured (`/auth/callback` redirect URL)

### 1. Clone & Install Frontend Dependencies

```bash
git clone https://github.com/Faizankhan-cyber/briefly-ai.git
cd briefly-ai
npm install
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
| `GEMINI_MODEL` | Python Pipeline | Gemini model ID (defaults to `gemini-3.8-flash`) |
| `SUPABASE_URL` | Python Pipeline | Supabase project URL for PostgREST upserts |
| `SUPABASE_SECRET_KEY` | Python Pipeline | Supabase secret/service key (never expose to client) |

### 3. Apply Supabase Schema & Migrations

Run [`supabase/schema.sql`](supabase/schema.sql) and [`supabase/migrations/20261211_create_bookmarks.sql`](supabase/migrations/20261211_create_bookmarks.sql) in the Supabase SQL Editor to provision `public.profiles`, `public.updates`, `public.bookmarks`, indexes, grants, and RLS policies.

### 4. Start the Next.js Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Useful verification scripts:

```bash
npx tsc --noEmit   # Type-check TypeScript
npm run lint       # Run ESLint
npm run build      # Verify production build
```

### 5. Run the Python Briefing Pipeline (Optional)

For virtual environment setup, dry-run previews, live Gemini ingestion, and running the offline `pytest` suite, see [`pipeline/README.md`](pipeline/README.md).

---

## Repository Structure

```text
.
├── .github/workflows/
│   ├── ci.yml                  # Next.js lint + production build CI
│   ├── daily-briefing.yml      # Scheduled daily RSS + Gemini ingestion (02:00 UTC)
│   └── pipeline-ci.yml         # Python pytest CI for pipeline changes
├── pipeline/
│   ├── tests/                  # Offline pytest unit tests (fetcher, filters, storage, summarizer)
│   ├── fetcher.py              # RSS/Atom fetching & normalization
│   ├── filters.py              # URL canonicalization, 48h window & deduplication
│   ├── main.py                 # CLI entrypoint (--dry-run, --limit, --json)
│   ├── models.py               # Dataclasses & SUPPORTED_ROLES
│   ├── sources.json            # Curated RSS/Atom feed registry
│   ├── storage.py              # Supabase PostgREST client
│   ├── summarizer.py           # Gemini structured JSON summarization & role tagging
│   └── README.md               # Pipeline setup & CLI documentation
├── src/
│   ├── app/
│   │   ├── auth/callback/      # Supabase OAuth code exchange route
│   │   ├── dashboard/          # Main feed, Saved tab, Server Actions, loading & error UI
│   │   ├── login/              # GitHub OAuth sign-in page
│   │   ├── error.tsx           # Root error boundary
│   │   ├── layout.tsx          # Root layout & SEO/OpenGraph metadata
│   │   ├── not-found.tsx       # Custom 404 page
│   │   ├── page.tsx            # Public landing page
│   │   ├── robots.ts           # robots.txt metadata route
│   │   └── sitemap.ts          # sitemap.xml metadata route
│   ├── components/             # BriefingCard, BookmarkButton, RoleFilterBar, FeedFilterControls, DefaultRoleSwitcher, Navbar, Footer
│   ├── lib/                    # Supabase SSR clients, roles config, updates & bookmarks query/filter helpers
│   └── proxy.ts                # Next.js session refresh proxy
├── supabase/
│   ├── migrations/             # Incremental SQL migrations (bookmarks schema, indexes & RLS)
│   └── schema.sql              # Baseline Supabase schema & RLS policies
├── .env.example                # Environment variable template
└── next.config.ts              # Next.js config & HTTP security headers
```
