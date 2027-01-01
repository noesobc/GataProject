-- Projects and their members. Membership is the base of every other policy.

-- Letters and digits that cannot be confused with each other (no 0, O, 1, I).
create function public.generate_invite_code()
returns text
language sql
volatile
set search_path = ''
as $$
  select string_agg(substr('ABCDEFGHJKLMNPQRSTUVWXYZ23456789', floor(random() * 32)::int + 1, 1), '')
  from generate_series(1, 6);
$$;

revoke execute on function public.generate_invite_code() from public, anon;
-- Used as a column default, so it runs with the permissions of whoever inserts.
grant execute on function public.generate_invite_code() to authenticated;

create table public.projects (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 1 and 80),
  description text check (char_length(description) <= 500),
  due_date date,
  color text not null check (color in ('sky', 'peach', 'lilac', 'mint', 'lemon')),
  owner_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  invite_code text not null unique default public.generate_invite_code() check (invite_code ~ '^[A-Z0-9]{6}$'),
  created_at timestamptz not null default now()
);

create index projects_owner_id_idx on public.projects (owner_id);

create table public.project_members (
  project_id uuid not null references public.projects (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (project_id, user_id)
);

create index project_members_user_id_idx on public.project_members (user_id);

-- Security definer so policies can check membership without recursing into
-- the policies of project_members itself.
create function public.is_member(target_project_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.project_members
    where project_id = target_project_id
      and user_id = (select auth.uid())
  );
$$;

revoke execute on function public.is_member(uuid) from public, anon;
grant execute on function public.is_member(uuid) to authenticated;

create function public.shares_project_with(other_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.project_members mine
    join public.project_members theirs on theirs.project_id = mine.project_id
    where mine.user_id = (select auth.uid())
      and theirs.user_id = other_user_id
  );
$$;

revoke execute on function public.shares_project_with(uuid) from public, anon;
grant execute on function public.shares_project_with(uuid) to authenticated;

create function public.add_owner_as_member()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.project_members (project_id, user_id)
  values (new.id, new.owner_id);
  return new;
end;
$$;

revoke execute on function public.add_owner_as_member() from public, anon, authenticated;

create trigger on_project_created
  after insert on public.projects
  for each row execute function public.add_owner_as_member();

-- projects: owner_id and invite_code are never granted, so the app cannot set or change them.
alter table public.projects enable row level security;

revoke all on table public.projects from public, anon, authenticated;
grant select, delete on table public.projects to authenticated;
grant insert (name, description, due_date, color) on table public.projects to authenticated;
grant update (name, description, due_date, color) on table public.projects to authenticated;

-- The owner check lets insert ... returning read the new row.
create policy "Members read their projects"
  on public.projects for select to authenticated
  using (owner_id = (select auth.uid()) or public.is_member(id));

create policy "Users create projects they own"
  on public.projects for insert to authenticated
  with check (owner_id = (select auth.uid()));

create policy "Members edit their projects"
  on public.projects for update to authenticated
  using (public.is_member(id))
  with check (public.is_member(id));

create policy "Owners delete their projects"
  on public.projects for delete to authenticated
  using (owner_id = (select auth.uid()));

-- project_members: rows are added by the owner trigger and, in T08, by joining with a code.
alter table public.project_members enable row level security;

revoke all on table public.project_members from public, anon, authenticated;
grant select, delete on table public.project_members to authenticated;

create policy "Members read the members of their projects"
  on public.project_members for select to authenticated
  using (public.is_member(project_id));

create policy "Members leave projects they do not own"
  on public.project_members for delete to authenticated
  using (
    user_id = (select auth.uid())
    and not exists (
      select 1
      from public.projects
      where projects.id = project_members.project_id
        and projects.owner_id = (select auth.uid())
    )
  );

create policy "Members read the profiles of their project mates"
  on public.profiles for select to authenticated
  using (public.shares_project_with(id));
