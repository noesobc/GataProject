-- Team chat. Messages cannot be edited or deleted.

create table public.messages (
  -- The app may send its own id, so a retried message is not stored twice.
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  author_id uuid default auth.uid() references public.profiles (id) on delete set null,
  body text not null check (char_length(btrim(body)) between 1 and 2000),
  created_at timestamptz not null default now()
);

create index messages_project_created_idx on public.messages (project_id, created_at);

-- author_id is never granted, so nobody can write in someone else's name.
alter table public.messages enable row level security;

revoke all on table public.messages from public, anon, authenticated;
grant select on table public.messages to authenticated;
grant insert (id, project_id, body) on table public.messages to authenticated;

create policy "Members read messages"
  on public.messages for select to authenticated
  using (public.is_member(project_id));

create policy "Members send messages"
  on public.messages for insert to authenticated
  with check (public.is_member(project_id) and author_id = (select auth.uid()));
