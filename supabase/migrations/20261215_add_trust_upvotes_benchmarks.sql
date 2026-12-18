-- RoleBrief Trust Signals, Niche Streams, Benchmarks, and Upvotes Migration
-- Extends public.updates with trust/health/benchmark fields and adds public.upvotes with RLS.

alter table public.updates
  add column if not exists stream text not null default 'dev_tools',
  add column if not exists architecture_type text not null default 'unknown',
  add column if not exists underlying_model text,
  add column if not exists supports_byok boolean not null default false,
  add column if not exists supports_local boolean not null default false,
  add column if not exists health_status text not null default 'active',
  add column if not exists last_checked_at timestamptz,
  add column if not exists repo_url text,
  add column if not exists benchmark_prompt text,
  add column if not exists benchmark_output text;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'updates_stream_check'
      and conrelid = 'public.updates'::regclass
  ) then
    alter table public.updates
      add constraint updates_stream_check
      check (stream in ('dev_tools', 'ai_agents', 'study_productivity'));
  end if;

  if not exists (
    select 1
    from pg_constraint
    where conname = 'updates_architecture_type_check'
      and conrelid = 'public.updates'::regclass
  ) then
    alter table public.updates
      add constraint updates_architecture_type_check
      check (
        architecture_type in (
          'native_model',
          'open_source',
          'api_wrapper',
          'unknown'
        )
      );
  end if;

  if not exists (
    select 1
    from pg_constraint
    where conname = 'updates_health_status_check'
      and conrelid = 'public.updates'::regclass
  ) then
    alter table public.updates
      add constraint updates_health_status_check
      check (health_status in ('active', 'stale_90d', 'offline', 'unknown'));
  end if;
end $$;

alter table public.updates
  drop constraint if exists updates_pricing_tier_check;

alter table public.updates
  add constraint updates_pricing_tier_check
  check (
    pricing_tier in (
      'free',
      'free_api',
      'freemium',
      'open_source',
      'paid',
      'unknown'
    )
  );

create index if not exists idx_updates_stream_published_at
  on public.updates (stream, published_at desc);

create index if not exists idx_updates_architecture_type
  on public.updates (architecture_type);

create index if not exists idx_updates_health_status
  on public.updates (health_status);

-- Community upvotes table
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
