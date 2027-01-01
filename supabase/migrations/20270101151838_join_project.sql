-- Joining with an invite code. Security definer because project_members has no
-- insert grant: this function is the only way to add yourself to a project.
create function public.join_project(code text)
returns uuid
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  target_project_id uuid;
  normalized_code text := upper(regexp_replace(coalesce(code, ''), '\s', '', 'g'));
begin
  if (select auth.uid()) is null then
    raise exception 'Not authenticated' using errcode = '42501';
  end if;

  select id into target_project_id
  from public.projects
  where invite_code = normalized_code;

  if target_project_id is null then
    raise exception 'Invite code not found' using errcode = 'P0002';
  end if;

  -- Joining twice is not an error: the member already exists and the project opens.
  insert into public.project_members (project_id, user_id)
  values (target_project_id, (select auth.uid()))
  on conflict (project_id, user_id) do nothing;

  return target_project_id;
end;
$$;

revoke execute on function public.join_project(text) from public, anon;
grant execute on function public.join_project(text) to authenticated;
