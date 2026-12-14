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

### Database Schema (`public.updates`)
Canonical schema lives in `supabase/schema.sql`, with incremental idempotent migrations in `supabase/migrations/` (including `supabase/migrations/20261214_add_tool_launch_metadata.sql`) and optional local/dev sample data in `supabase/seed_v2_tools.sql`.

`public.updates` extends the v1 briefing columns (`id`, `title`, `summary`, `why_it_matters`, `action_item`, `source_name`, `source_url`, `roles`, `published_at`, `created_at`) with 5 v2 tool-launch columns:
- `tool_url` (`text`, nullable): Direct URL to try the tool; falls back to `source_url` via `getPrimaryToolUrl` when null/empty.
- `pricing_tier` (`text not null default 'unknown'`, `CHECK` constraint `updates_pricing_tier_check`): `'free'`, `'freemium'`, `'open_source'`, `'paid'`, `'unknown'`.
- `tool_category` (`text not null default 'other'`, `CHECK` constraint `updates_tool_category_check`): `'coding'`, `'design'`, `'cloud_devops'`, `'security'`, `'data_ai'`, `'productivity'`, `'automation'`, `'other'`.
- `launch_type` (`text not null default 'new_tool'`, `CHECK` constraint `updates_launch_type_check`): `'new_tool'`, `'major_release'`, `'open_source_drop'`.
- `tagline` (`text`, nullable): Short one-line pitch displayed on tool cards and included in keyword search.

v2 btree indexes on `public.updates`: `idx_updates_pricing_tier`, `idx_updates_tool_category`, and `idx_updates_launch_type_published_at` (`(launch_type, published_at desc)`).

### Data & Filtering Conventions
- `src/lib/tool-meta.ts` is the **single source of truth** for `PRICING_TIERS`, `TOOL_CATEGORIES`, `LAUNCH_TYPES`, their display labels (`*_LABELS`), defensive normalizers (`normalizePricingTier`, `normalizeToolCategory`, `normalizeLaunchType`), and URL filter parsers (`parsePricingFilter`, `parseCategoryFilter`). Keep these values verbatim with the Postgres `CHECK` constraints.
- `src/lib/updates.ts` exports `BRIEFING_SELECT_COLUMNS` and `normalizeBriefingUpdate`, which are shared by both `src/lib/updates.ts` (`getBriefings`) and `src/lib/bookmarks.ts` (`getBookmarkedBriefings`) so the main feed and Saved view stay in sync and legacy v1 rows normalize safely.
- Pure filtering and URL helpers (`getAvailableSources`, `getAvailableCategories`, `getAvailablePricingTiers`, `filterBriefings`, `getPrimaryToolUrl`) live in `src/lib/updates.ts`.

### Pipeline Direction (Days 2–3)
- `pipeline/` is pivoting from general RSS blogs to launch sources (**Product Hunt**, **Hacker News `Show HN`**, **Reddit maker feeds**, and **GitHub Trending**).
- Gemini acts as a **strict launch gatekeeper** (rejecting non-launch news/commentary) and **structured tool analyst** outputting the v2 metadata fields (`tool_url`, `pricing_tier`, `tool_category`, `launch_type`, `tagline`, plus role tags, `summary`, `why_it_matters`, and `action_item`).

### Security & Verification Guardrails
- **Least-privilege RLS:** Keep `public.updates` read-only for `authenticated` (service-role writes only) and enforce per-user `auth.uid()` RLS policies on `public.profiles` and `public.bookmarks`.
- **Server-only secrets:** Never commit `.env*` files or expose service-role/API keys (`SUPABASE_SECRET_KEY`, Gemini keys, etc.) in client components, `NEXT_PUBLIC_*` vars, or Git history.
- **Verification checks:** Run `npx tsc --noEmit`, `npm run lint`, and `npm run build` for Next.js changes (and `pytest` for `pipeline/` changes).
