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

create policy "Users can view their own profile"
  on public.profiles
  for select
  to authenticated
  using ((select auth.uid()) = id);

create policy "Users can insert their own profile"
  on public.profiles
  for insert
  to authenticated
  with check ((select auth.uid()) = id);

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
  what_changed text not null,
  why_it_matters text not null,
  source_name text,
  source_url text not null unique,
  roles text[] not null default '{}',
  published_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create index if not exists idx_updates_roles
  on public.updates using gin (roles);

create index if not exists idx_updates_published_at
  on public.updates (published_at desc);

alter table public.updates enable row level security;

revoke all on public.updates from anon, authenticated;
grant select on public.updates to authenticated;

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

create index if not exists idx_bookmarks_user_id
  on public.bookmarks (user_id);

alter table public.bookmarks enable row level security;

revoke all on public.bookmarks from anon, authenticated;
grant select, insert, delete on public.bookmarks to authenticated;

create policy "Users can view their own bookmarks"
  on public.bookmarks
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users can insert their own bookmarks"
  on public.bookmarks
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "Users can delete their own bookmarks"
  on public.bookmarks
  for delete
  to authenticated
  using ((select auth.uid()) = user_id);
