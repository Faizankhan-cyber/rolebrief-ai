-- RoleBrief Supabase Schema

-- 1. Profiles
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  role text,
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

revoke all on public.profiles from anon, authenticated;
grant select, insert, update on public.profiles to authenticated;

drop policy if exists "Users can view their own profile" on public.profiles;
create policy "Users can view their own profile"
  on public.profiles
  for select
  to authenticated
  using ((select auth.uid()) = id);

drop policy if exists "Users can insert their own profile" on public.profiles;
create policy "Users can insert their own profile"
  on public.profiles
  for insert
  to authenticated
  with check ((select auth.uid()) = id);

drop policy if exists "Users can update their own profile" on public.profiles;
create policy "Users can update their own profile"
  on public.profiles
  for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- 2. Updates
create table if not exists public.updates (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  summary text not null,
  why_it_matters text not null,
  action_item text,
  source_name text,
  source_url text not null unique,
  roles text[] not null default '{}',
  published_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  tool_url text,
  pricing_tier text not null default 'unknown',
  tool_category text not null default 'other',
  launch_type text not null default 'new_tool',
  tagline text,
  stream text not null default 'dev_tools',
  architecture_type text not null default 'unknown',
  underlying_model text,
  supports_byok boolean not null default false,
  supports_local boolean not null default false,
  health_status text not null default 'active',
  last_checked_at timestamptz,
  repo_url text,
  benchmark_prompt text,
  benchmark_output text,
  constraint updates_pricing_tier_check
    check (
      pricing_tier in (
        'free',
        'free_api',
        'freemium',
        'open_source',
        'paid',
        'unknown'
      )
    ),
  constraint updates_tool_category_check
    check (
      tool_category in (
        'coding',
        'design',
        'cloud_devops',
        'security',
        'data_ai',
        'productivity',
        'automation',
        'other'
      )
    ),
  constraint updates_launch_type_check
    check (launch_type in ('new_tool', 'major_release', 'open_source_drop')),
  constraint updates_stream_check
    check (stream in ('dev_tools', 'ai_agents', 'study_productivity')),
  constraint updates_architecture_type_check
    check (
      architecture_type in (
        'native_model',
        'open_source',
        'api_wrapper',
        'unknown'
      )
    ),
  constraint updates_health_status_check
    check (health_status in ('active', 'stale_90d', 'offline', 'unknown'))
);

create index if not exists idx_updates_roles
  on public.updates using gin (roles);

create index if not exists idx_updates_published_at
  on public.updates (published_at desc);

create index if not exists idx_updates_pricing_tier
  on public.updates (pricing_tier);

create index if not exists idx_updates_tool_category
  on public.updates (tool_category);

create index if not exists idx_updates_launch_type_published_at
  on public.updates (launch_type, published_at desc);

create index if not exists idx_updates_stream_published_at
  on public.updates (stream, published_at desc);

create index if not exists idx_updates_architecture_type
  on public.updates (architecture_type);

create index if not exists idx_updates_health_status
  on public.updates (health_status);

alter table public.updates enable row level security;

revoke all on public.updates from anon, authenticated;
grant select on public.updates to authenticated;

drop policy if exists "Authenticated users can read updates" on public.updates;
create policy "Authenticated users can read updates"
  on public.updates
  for select
  to authenticated
  using (true);

-- 3. Bookmarks
create table if not exists public.bookmarks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  update_id uuid not null references public.updates (id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (user_id, update_id)
);

create index if not exists idx_bookmarks_user_created_at
  on public.bookmarks (user_id, created_at desc);

create index if not exists idx_bookmarks_update_id
  on public.bookmarks (update_id);

alter table public.bookmarks enable row level security;

revoke all on public.bookmarks from anon, authenticated;
grant select, insert, delete on public.bookmarks to authenticated;

drop policy if exists "Users can view their own bookmarks" on public.bookmarks;
create policy "Users can view their own bookmarks"
  on public.bookmarks
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users can insert their own bookmarks" on public.bookmarks;
create policy "Users can insert their own bookmarks"
  on public.bookmarks
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can delete their own bookmarks" on public.bookmarks;
create policy "Users can delete their own bookmarks"
  on public.bookmarks
  for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- 4. Upvotes
create table if not exists public.upvotes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  update_id uuid not null references public.updates (id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (user_id, update_id)
);

create index if not exists idx_upvotes_update_id
  on public.upvotes (update_id);

create index if not exists idx_upvotes_user_id
  on public.upvotes (user_id);

alter table public.upvotes enable row level security;

revoke all on public.upvotes from anon, authenticated;
grant select, insert, delete on public.upvotes to authenticated;

drop policy if exists "Authenticated users can read upvotes" on public.upvotes;
create policy "Authenticated users can read upvotes"
  on public.upvotes
  for select
  to authenticated
  using (true);

drop policy if exists "Users can insert their own upvotes" on public.upvotes;
create policy "Users can insert their own upvotes"
  on public.upvotes
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can delete their own upvotes" on public.upvotes;
create policy "Users can delete their own upvotes"
  on public.upvotes
  for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- 5. Tool Submissions
create table if not exists public.tool_submissions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  tool_name text not null,
  tool_url text not null,
  repo_url text,
  tagline text not null,
  stream text not null default 'dev_tools',
  pricing_tier text not null default 'unknown',
  supports_byok boolean not null default false,
  supports_local boolean not null default false,
  notes text,
  status text not null default 'pending',
  created_at timestamptz not null default now(),
  constraint tool_submissions_name_len_check
    check (char_length(trim(tool_name)) between 2 and 120),
  constraint tool_submissions_tagline_len_check
    check (char_length(trim(tagline)) between 6 and 200),
  constraint tool_submissions_tool_url_check
    check (tool_url ~* '^https?://'),
  constraint tool_submissions_repo_url_check
    check (repo_url is null or repo_url ~* '^https?://'),
  constraint tool_submissions_stream_check
    check (stream in ('dev_tools', 'ai_agents', 'study_productivity')),
  constraint tool_submissions_pricing_tier_check
    check (
      pricing_tier in (
        'free',
        'free_api',
        'freemium',
        'open_source',
        'paid',
        'unknown'
      )
    ),
  constraint tool_submissions_status_check
    check (status in ('pending', 'approved', 'rejected'))
);

create index if not exists idx_tool_submissions_user_created_at
  on public.tool_submissions (user_id, created_at desc);

create index if not exists idx_tool_submissions_status_created_at
  on public.tool_submissions (status, created_at desc);

create unique index if not exists idx_tool_submissions_user_tool_url
  on public.tool_submissions (user_id, lower(tool_url));

alter table public.tool_submissions enable row level security;

revoke all on public.tool_submissions from anon, authenticated;
grant select, insert on public.tool_submissions to authenticated;

drop policy if exists "Users can view their own tool submissions" on public.tool_submissions;
create policy "Users can view their own tool submissions"
  on public.tool_submissions
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users can insert pending tool submissions" on public.tool_submissions;
create policy "Users can insert pending tool submissions"
  on public.tool_submissions
  for insert
  to authenticated
  with check (
    (select auth.uid()) = user_id
    and status = 'pending'
  );
