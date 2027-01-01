-- History and AI summaries. Read-only for the app: triggers (T14) and the
-- Edge Function (T15) write them.

create table public.activity_events (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  actor_id uuid references public.profiles (id) on delete set null,
  kind text not null check (kind in ('task_created', 'task_status_changed', 'task_deleted', 'member_joined')),
  -- Kept as text so the event still reads well after the task is deleted.
  task_title text,
  new_status text check (new_status in ('todo', 'doing', 'done')),
  created_at timestamptz not null default now()
);

create index activity_events_project_created_idx on public.activity_events (project_id, created_at);

create table public.ai_summaries (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  content text not null,
  created_at timestamptz not null default now()
);

create index ai_summaries_project_created_idx on public.ai_summaries (project_id, created_at);

alter table public.activity_events enable row level security;

revoke all on table public.activity_events from public, anon, authenticated;
grant select on table public.activity_events to authenticated;

create policy "Members read activity"
  on public.activity_events for select to authenticated
  using (public.is_member(project_id));

alter table public.ai_summaries enable row level security;

revoke all on table public.ai_summaries from public, anon, authenticated;
grant select on table public.ai_summaries to authenticated;

create policy "Members read summaries"
  on public.ai_summaries for select to authenticated
  using (public.is_member(project_id));
