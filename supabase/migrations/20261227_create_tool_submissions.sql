-- RoleBrief v2: Community AI tool launch submissions queue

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
