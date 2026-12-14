-- RoleBrief Tool Launch Metadata Migration
-- Extends public.updates with AI tool launch fields, check constraints, and indexes.

alter table public.updates
  add column if not exists tool_url text,
  add column if not exists pricing_tier text not null default 'unknown',
  add column if not exists tool_category text not null default 'other',
  add column if not exists launch_type text not null default 'new_tool',
  add column if not exists tagline text;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'updates_pricing_tier_check'
      and conrelid = 'public.updates'::regclass
  ) then
    alter table public.updates
      add constraint updates_pricing_tier_check
      check (pricing_tier in ('free', 'freemium', 'open_source', 'paid', 'unknown'));
  end if;

  if not exists (
    select 1
    from pg_constraint
    where conname = 'updates_tool_category_check'
      and conrelid = 'public.updates'::regclass
  ) then
    alter table public.updates
      add constraint updates_tool_category_check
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
      );
  end if;

  if not exists (
    select 1
    from pg_constraint
    where conname = 'updates_launch_type_check'
      and conrelid = 'public.updates'::regclass
  ) then
    alter table public.updates
      add constraint updates_launch_type_check
      check (launch_type in ('new_tool', 'major_release', 'open_source_drop'));
  end if;
end $$;

create index if not exists idx_updates_pricing_tier
  on public.updates (pricing_tier);

create index if not exists idx_updates_tool_category
  on public.updates (tool_category);

create index if not exists idx_updates_launch_type_published_at
  on public.updates (launch_type, published_at desc);
