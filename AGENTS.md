<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## RoleBrief v2 — Project Context

### Product Direction (v2)
- RoleBrief is a **100% Daily AI Tool Launch discovery platform by role**—focused on new AI tools, open-source drops, and major feature releases, **not** generic tech/blog news.
- Supported role slugs (defined in `src/lib/roles.ts`): `cloud-engineer`, `security-analyst`, `software-developer`, `data-ai-engineer`, `product-manager`, `student`.

### Database Schema (`public.updates` & `public.upvotes`)
Canonical schema lives in `supabase/schema.sql`, with incremental idempotent migrations in `supabase/migrations/` (`20261214_add_tool_launch_metadata.sql`, `20261215_add_trust_upvotes_benchmarks.sql`) and optional local/dev sample data in `supabase/seed_v2_tools.sql`.

`public.updates` extends the v1 briefing columns (`id`, `title`, `summary`, `why_it_matters`, `action_item`, `source_name`, `source_url`, `roles`, `published_at`, `created_at`) with v2 tool-launch, trust, stream, health, and benchmark columns:
- `tool_url` (`text`, nullable): Direct URL to try the tool; falls back to `source_url` via `getPrimaryToolUrl` when null/empty.
- `pricing_tier` (`text not null default 'unknown'`, `updates_pricing_tier_check`): `'free'`, `'free_api'`, `'freemium'`, `'open_source'`, `'paid'`, `'unknown'`.
- `tool_category` (`text not null default 'other'`, `updates_tool_category_check`): `'coding'`, `'design'`, `'cloud_devops'`, `'security'`, `'data_ai'`, `'productivity'`, `'automation'`, `'other'`.
- `launch_type` (`text not null default 'new_tool'`, `updates_launch_type_check`): `'new_tool'`, `'major_release'`, `'open_source_drop'`.
- `tagline` (`text`, nullable): Short one-line pitch displayed on tool cards and included in keyword search.
- `stream` (`text not null default 'dev_tools'`, `updates_stream_check`): `'dev_tools'`, `'ai_agents'`, `'study_productivity'`.
- `architecture_type` (`text not null default 'unknown'`, `updates_architecture_type_check`): `'native_model'`, `'open_source'`, `'api_wrapper'`, `'unknown'`.
- `underlying_model` (`text`, nullable): Model powering the tool (included in keyword search).
- `supports_byok` (`boolean not null default false`) and `supports_local` (`boolean not null default false`).
- `health_status` (`text not null default 'active'`, `updates_health_status_check`): `'active'`, `'stale_90d'`, `'offline'`, `'unknown'`, paired with `last_checked_at` (`timestamptz`) and optional `repo_url` (`text`).
- `benchmark_prompt` (`text`, nullable) and `benchmark_output` (`text`, nullable): Verified side-by-side output preview rendered by `BenchmarkPreview`.

`public.upvotes` stores community votes (`unique (user_id, update_id)`) with RLS allowing `authenticated` `SELECT` for count aggregation and per-user `(select auth.uid()) = user_id` `INSERT`/`DELETE`.

`public.tool_submissions` (`supabase/migrations/20261227_create_tool_submissions.sql`) stores community tool launch submissions with strict RLS (`SELECT` own rows, `INSERT` only with `(select auth.uid()) = user_id` and `status = 'pending'`).

### Data, Actions & UI Conventions
- `src/lib/tool-meta.ts` is the **single source of truth** for `PRICING_TIERS`, `TOOL_CATEGORIES`, `LAUNCH_TYPES`, `TOOL_STREAMS`, `ARCHITECTURE_TYPES`, `HEALTH_STATUSES`, `FEED_SORT_OPTIONS`, `getPrimaryToolUrl`, their display labels (`*_LABELS`), defensive normalizers, and URL filter parsers. Keep these values verbatim with the Postgres `CHECK` constraints.
- `src/lib/briefings-utils.ts` holds pure, framework-free helpers (`BRIEFING_SELECT_COLUMNS`, `normalizeBriefingUpdate`, `filterBriefings`, `sortBriefings`, `groupUpdatesByLaunchDate`, `getFeedStats`, `getStreamCounts`, `parseFeedLimit`, `getAvailable*`) re-exported by `src/lib/updates.ts` alongside server queries (`getBriefings` with exact-count pagination, `getBriefingById`, `getRelatedBriefings`).
- `src/lib/upvotes.ts` (`getUpvoteSummary`), `src/lib/submissions.ts` (`getUserSubmissions`), and `src/app/dashboard/actions.ts` (`toggleUpvote`, `toggleBookmark`, `updateDefaultRole`, `submitToolLaunch`) handle server-side mutations.
- Key v2 routes & UI components: `/dashboard`, `/tools/[id]`, `/api/feed` (authenticated JSON & RSS 2.0 export), `FeedStatsBar`, `FeedSubscribeMenu`, `StreamTabs`, `RoleFilterBar`, `FeedFilterControls`, `ActiveFilterChips`, `BriefingCard` (click-to-filter badges + `CopyTextButton`), `ToolTrustBadges`, `BenchmarkPreview`, `ShareToolButton`, `ToolCompareProvider`, `ExportStackButton`, `LoadMoreControls`, `SubmitToolModal` (`n` shortcut), `KeyboardShortcutsModal` (`?`, `1`–`4`, `s`, `n`), and `UpvoteButton`.

### Pipeline Architecture (v2)
- `pipeline/sources.json` ingests launch feeds (**Product Hunt**, **Hacker News `Show HN`** via Algolia API, **GitHub AI Repos** via GitHub Repositories Search API, **GitHub Trending**, **Reddit maker feeds** including `r/LocalLLaMA`, `r/SideProject`, `r/webdev`, `r/ArtificialInteligence`, and AI release feeds).
- `pipeline/fetcher.py` supports RSS/Atom (`source_type: "rss"`), Algolia Show HN JSON (`source_type: "hn_show"` with `Show HN:` prefix cleanup and `min_points` filtering), and GitHub Repositories Search API (`source_type: "github_search"` with optional `GITHUB_TOKEN`), plus automatic GitHub `repo_url` extraction.
- `pipeline/filters.py` applies 48h recency filtering, pre-LLM AI/tool keyword relevance filtering (`filter_relevant_candidates`), URL canonicalization, cross-source URL + normalized-title deduplication (retaining highest-signal candidates by `points_or_stars`), and per-source capping.
- `pipeline/summarizer.py` runs Gemini as a **strict launch gatekeeper** (`is_tool_launch`) and **structured tool analyst** with per-request HTTP timeouts (`HttpOptions`), 503/429 exponential backoff retries, and automatic fallback model switching.
- `pipeline/health.py` verifies URL reachability and 90-day staleness (`--check-health` and `--recheck-existing`), persisted incrementally by batch in `pipeline/main.py` (with `--dry-run` / `--dry-run-fetch` preview modes) and `pipeline/storage.py`.

### Security & Verification Guardrails
- **Least-privilege RLS:** Keep `public.updates` read-only for `authenticated` (service-role writes only) and enforce per-user `auth.uid()` RLS policies on `public.profiles`, `public.bookmarks`, `public.upvotes`, and `public.tool_submissions`.
- **Server-only secrets:** Never commit `.env*` files or expose service-role/API keys (`SUPABASE_SECRET_KEY`, Gemini keys, etc.) in client components, `NEXT_PUBLIC_*` vars, or Git history.
- **Verification checks:** Run `npx next typegen && npx tsc --noEmit`, `npm run lint`, `npm test`, and `npm run build` for Next.js changes (and `python -m pytest pipeline/tests -v` for `pipeline/` changes).
