import { useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query';

import { logProjectError, ProjectUnavailableError } from '@/features/projects/errors';
import { countTasks, type TaskCounts } from '@/features/projects/progress';
import { normalizeInviteCode, type ProjectColor, type ProjectInput } from '@/features/projects/validation';
import { supabase } from '@/lib/supabase';
import { projectColors } from '@/theme';

export type Member = { id: string; name: string };

export type ProjectSummary = {
  id: string;
  name: string;
  color: ProjectColor;
  dueDate: string | null;
  members: Member[];
  counts: TaskCounts;
};

export type Project = {
  id: string;
  name: string;
  description: string | null;
  color: ProjectColor;
  dueDate: string | null;
  inviteCode: string;
  ownerId: string;
  members: Member[];
};

export const projectsKey = ['projects'] as const;
// Every query with data of one project (tasks, chat, activity...) must start with
// this key, so leaving or deleting the project clears all of it at once.
export const projectKey = (projectId: string) => ['project', projectId] as const;

function toProjectColor(color: string): ProjectColor {
  return color in projectColors ? (color as ProjectColor) : 'lilac';
}

type MemberRow = { joined_at: string; profiles: { id: string; name: string } | null };

// Oldest member first, so the owner usually leads the avatars.
function toMembers(rows: MemberRow[]): Member[] {
  return [...rows]
    .sort((a, b) => a.joined_at.localeCompare(b.joined_at))
    .flatMap(({ profiles }) => (profiles ? [{ id: profiles.id, name: profiles.name }] : []));
}

const MEMBERS = 'project_members(joined_at, profiles(id, name))';

export function useProjects() {
  return useQuery({
    queryKey: projectsKey,
    queryFn: async (): Promise<ProjectSummary[]> => {
      const { data, error } = await supabase
        .from('projects')
        .select(`id, name, color, due_date, ${MEMBERS}, tasks(status)`)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data.map((row) => ({
        id: row.id,
        name: row.name,
        color: toProjectColor(row.color),
        dueDate: row.due_date,
        members: toMembers(row.project_members),
        counts: countTasks(row.tasks),
      }));
    },
  });
}

// Null when the project does not exist or the user is not a member: RLS hides both the same way.
export function useProject(projectId: string, { enabled = true }: { enabled?: boolean } = {}) {
  return useQuery({
    queryKey: projectKey(projectId),
    enabled,
    queryFn: async (): Promise<Project | null> => {
      const { data, error } = await supabase
        .from('projects')
        .select(`id, name, description, color, due_date, invite_code, owner_id, ${MEMBERS}`)
        .eq('id', projectId)
        .maybeSingle();
      if (error) throw error;
      if (!data) return null;
      return {
        id: data.id,
        name: data.name,
        description: data.description,
        color: toProjectColor(data.color),
        dueDate: data.due_date,
        inviteCode: data.invite_code,
        ownerId: data.owner_id,
        members: toMembers(data.project_members),
      };
    },
  });
}

export function useCreateProject() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: ProjectInput): Promise<string> => {
      const { data, error } = await supabase.from('projects').insert(input).select('id').single();
      if (error) throw error;
      return data.id;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: projectsKey }),
    onError: (error) => logProjectError('create', error),
  });
}

export function useUpdateProject(projectId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: ProjectInput): Promise<void> => {
      // Reading the row back tells a saved change from one that RLS ignored.
      const { data, error } = await supabase.from('projects').update(input).eq('id', projectId).select('id');
      if (error) throw error;
      if (data.length === 0) throw new ProjectUnavailableError();
    },
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: projectsKey }),
        queryClient.invalidateQueries({ queryKey: projectKey(projectId) }),
      ]),
    onError: (error) => logProjectError('update', error),
  });
}

// Returns the id of the project. Joining a project you are already in just returns its id.
export function useJoinProject() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (code: string): Promise<string> => {
      const { data, error } = await supabase.rpc('join_project', { code: normalizeInviteCode(code) });
      if (error) throw error;
      return data;
    },
    onSuccess: (projectId) =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: projectsKey }),
        queryClient.invalidateQueries({ queryKey: projectKey(projectId) }),
      ]),
    onError: (error) => logProjectError('join', error),
  });
}

function forgetProject(queryClient: QueryClient, projectId: string): void {
  queryClient.setQueryData<ProjectSummary[]>(projectsKey, (projects) =>
    projects?.filter((project) => project.id !== projectId),
  );
  queryClient.removeQueries({ queryKey: projectKey(projectId) });
}

export function useLeaveProject(projectId: string, userId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (): Promise<void> => {
      const { data, error } = await supabase
        .from('project_members')
        .delete()
        .eq('project_id', projectId)
        .eq('user_id', userId)
        .select('user_id');
      if (error) throw error;
      if (data.length === 0) throw new ProjectUnavailableError();
    },
    onSuccess: () => forgetProject(queryClient, projectId),
    onError: (error) => logProjectError('leave', error),
  });
}

export function useDeleteProject(projectId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (): Promise<void> => {
      const { data, error } = await supabase.from('projects').delete().eq('id', projectId).select('id');
      if (error) throw error;
      if (data.length === 0) throw new ProjectUnavailableError();
    },
    onSuccess: () => forgetProject(queryClient, projectId),
    onError: (error) => logProjectError('delete', error),
  });
}
