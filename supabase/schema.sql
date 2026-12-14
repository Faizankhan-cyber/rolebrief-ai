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
  constraint updates_pricing_tier_check
    check (pricing_tier in ('free', 'freemium', 'open_source', 'paid', 'unknown')),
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
    check (launch_type in ('new_tool', 'major_release', 'open_source_drop'))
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
