-- Tasks with three states and their subtasks.

create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 1 and 200),
  description text check (char_length(description) <= 2000),
  status text not null default 'todo' check (status in ('todo', 'doing', 'done')),
  assignee_id uuid,
  due_date date,
  created_by uuid default auth.uid() references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  -- The assignee must be a member of the same project. If they leave, the task is unassigned.
  foreign key (project_id, assignee_id)
    references public.project_members (project_id, user_id)
    on delete set null (assignee_id)
);

create index tasks_project_id_idx on public.tasks (project_id);
create index tasks_project_assignee_idx on public.tasks (project_id, assignee_id);

create table public.subtasks (
  id uuid primary key default gen_random_uuid(),
  task_id uuid not null references public.tasks (id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 1 and 200),
  done boolean not null default false,
  created_at timestamptz not null default now()
);

create index subtasks_task_id_idx on public.subtasks (task_id);

create function public.can_access_task(target_task_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.tasks
    where id = target_task_id
      and public.is_member(project_id)
  );
$$;

revoke execute on function public.can_access_task(uuid) from public, anon;
grant execute on function public.can_access_task(uuid) to authenticated;

-- tasks: created_by is never granted; project_id cannot change after creation.
alter table public.tasks enable row level security;

revoke all on table public.tasks from public, anon, authenticated;
grant select, delete on table public.tasks to authenticated;
grant insert (project_id, title, description, status, assignee_id, due_date) on table public.tasks to authenticated;
grant update (title, description, status, assignee_id, due_date) on table public.tasks to authenticated;

create policy "Members read tasks"
  on public.tasks for select to authenticated
  using (public.is_member(project_id));

create policy "Members create tasks"
  on public.tasks for insert to authenticated
  with check (public.is_member(project_id) and created_by = (select auth.uid()));

create policy "Members edit tasks"
  on public.tasks for update to authenticated
  using (public.is_member(project_id))
  with check (public.is_member(project_id));

create policy "Members delete tasks"
  on public.tasks for delete to authenticated
  using (public.is_member(project_id));

-- subtasks: task_id cannot change after creation.
alter table public.subtasks enable row level security;

revoke all on table public.subtasks from public, anon, authenticated;
grant select, delete on table public.subtasks to authenticated;
grant insert (task_id, title, done) on table public.subtasks to authenticated;
grant update (title, done) on table public.subtasks to authenticated;

create policy "Members read subtasks"
  on public.subtasks for select to authenticated
  using (public.can_access_task(task_id));

create policy "Members create subtasks"
  on public.subtasks for insert to authenticated
  with check (public.can_access_task(task_id));

create policy "Members edit subtasks"
  on public.subtasks for update to authenticated
  using (public.can_access_task(task_id))
  with check (public.can_access_task(task_id));

create policy "Members delete subtasks"
  on public.subtasks for delete to authenticated
  using (public.can_access_task(task_id));
