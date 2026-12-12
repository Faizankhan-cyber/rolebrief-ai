-- RoleBrief Bookmarks Migration
-- Adds user bookmarks table, indexes, and least-privilege RLS policies.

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
