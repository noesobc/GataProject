import { useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query';

import { projectKey, projectsKey } from '@/features/projects/useProjects';
import { logTaskError, TaskUnavailableError } from '@/features/tasks/errors';
import { toTaskStatus, type TaskStatus } from '@/features/tasks/status';
import type { TaskInput } from '@/features/tasks/validation';
import { supabase } from '@/lib/supabase';

export type TaskListItem = {
  id: string;
  title: string;
  status: TaskStatus;
  dueDate: string | null;
  assigneeId: string | null;
  subtasksDone: number;
  subtasksTotal: number;
};

export type Subtask = {
  id: string;
  title: string;
  done: boolean;
  // Shown before the server confirms it; it cannot be checked or deleted yet.
  pending?: boolean;
};

export type Task = {
  id: string;
  title: string;
  status: TaskStatus;
  assigneeId: string | null;
  dueDate: string | null;
  description: string | null;
  subtasks: Subtask[];
};

// Under projectKey, so leaving or deleting the project clears them too.
export const tasksKey = (projectId: string) => [...projectKey(projectId), 'tasks'] as const;
export const taskKey = (projectId: string, taskId: string) => [...projectKey(projectId), 'task', taskId] as const;
const subtasksMutationKey = (taskId: string) => ['subtasks', taskId] as const;

// Sooner due dates first, tasks without a date last, then the oldest first.
export function useTasks(projectId: string) {
  return useQuery({
    queryKey: tasksKey(projectId),
    queryFn: async (): Promise<TaskListItem[]> => {
      const { data, error } = await supabase
        .from('tasks')
        .select('id, title, status, due_date, assignee_id, subtasks(done)')
        .eq('project_id', projectId)
        .order('due_date', { ascending: true, nullsFirst: false })
        .order('created_at', { ascending: true });
      if (error) throw error;
      return data.map((row) => ({
        id: row.id,
        title: row.title,
        status: toTaskStatus(row.status),
        dueDate: row.due_date,
        assigneeId: row.assignee_id,
        subtasksDone: row.subtasks.filter((subtask) => subtask.done).length,
        subtasksTotal: row.subtasks.length,
      }));
    },
  });
}

// Null when the task does not exist or the user is not a member: RLS hides both the same way.
export function useTask(projectId: string, taskId: string, { enabled = true }: { enabled?: boolean } = {}) {
  return useQuery({
    queryKey: taskKey(projectId, taskId),
    enabled,
    queryFn: async (): Promise<Task | null> => {
      const { data, error } = await supabase
        .from('tasks')
        .select('id, title, status, assignee_id, due_date, description, subtasks(id, title, done)')
        .eq('id', taskId)
        .eq('project_id', projectId)
        .order('created_at', { referencedTable: 'subtasks', ascending: true })
        .maybeSingle();
      if (error) throw error;
      if (!data) return null;
      return {
        id: data.id,
        title: data.title,
        status: toTaskStatus(data.status),
        assigneeId: data.assignee_id,
        dueDate: data.due_date,
        description: data.description,
        subtasks: data.subtasks,
      };
    },
  });
}

// The project list shows the progress of every project, so it changes with the tasks.
function refreshTaskLists(queryClient: QueryClient, projectId: string) {
  return Promise.all([
    queryClient.invalidateQueries({ queryKey: tasksKey(projectId) }),
    queryClient.invalidateQueries({ queryKey: projectsKey }),
  ]);
}

// Returns the id of the new task.
export function useCreateTask(projectId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: TaskInput): Promise<string> => {
      const { data, error } = await supabase
        .from('tasks')
        .insert({ ...input, project_id: projectId })
        .select('id')
        .single();
      if (error) throw error;
      return data.id;
    },
    onSuccess: () => refreshTaskLists(queryClient, projectId),
    onError: (error) => logTaskError('create', error),
  });
}

// Sends only the changed columns, so it does not overwrite what another member saved meanwhile.
export function useUpdateTask(projectId: string, taskId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (changes: Partial<TaskInput>): Promise<void> => {
      if (Object.keys(changes).length === 0) return;
      // Reading the row back tells a saved change from one that RLS ignored.
      const { data, error } = await supabase.from('tasks').update(changes).eq('id', taskId).select('id');
      if (error) throw error;
      if (data.length === 0) throw new TaskUnavailableError();
    },
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: taskKey(projectId, taskId) }),
        refreshTaskLists(queryClient, projectId),
      ]),
    onError: (error) => logTaskError('update', error),
  });
}

export function useDeleteTask(projectId: string, taskId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (): Promise<void> => {
      const { data, error } = await supabase.from('tasks').delete().eq('id', taskId).select('id');
      if (error) throw error;
      if (data.length === 0) throw new TaskUnavailableError();
    },
    // The detail is left alone: removing it now would reload it while the screen closes.
    onSuccess: () => refreshTaskLists(queryClient, projectId),
    onError: (error) => logTaskError('delete', error),
  });
}

// Subtasks change on the screen at once and go back if the server refuses.
// Each rollback undoes only its own change, so two quick changes do not undo each other.

function setSubtasks(queryClient: QueryClient, projectId: string, taskId: string, update: (subtasks: Subtask[]) => Subtask[]) {
  queryClient.setQueryData<Task | null>(taskKey(projectId, taskId), (task) =>
    task ? { ...task, subtasks: update(task.subtasks) } : task,
  );
}

async function afterSubtaskChange(queryClient: QueryClient, projectId: string, taskId: string) {
  // A reload while another change is still on its way would bring back the old state.
  if (queryClient.isMutating({ mutationKey: subtasksMutationKey(taskId) }) <= 1) {
    await queryClient.invalidateQueries({ queryKey: taskKey(projectId, taskId) });
  }
  await queryClient.invalidateQueries({ queryKey: tasksKey(projectId) });
}

let temporaryId = 0;

// Id of a subtask until the server gives it its real one.
export function newSubtaskId(): string {
  temporaryId += 1;
  return `temporary-${temporaryId}`;
}

export function useAddSubtask(projectId: string, taskId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationKey: subtasksMutationKey(taskId),
    mutationFn: async ({ title }: { title: string; tempId: string }): Promise<Subtask> => {
      const { data, error } = await supabase
        .from('subtasks')
        .insert({ task_id: taskId, title })
        .select('id, title, done')
        .single();
      if (error) throw error;
      return data;
    },
    onMutate: async ({ title, tempId }) => {
      await queryClient.cancelQueries({ queryKey: taskKey(projectId, taskId) });
      setSubtasks(queryClient, projectId, taskId, (subtasks) => [...subtasks, { id: tempId, title, done: false, pending: true }]);
    },
    onSuccess: (saved, { tempId }) =>
      setSubtasks(queryClient, projectId, taskId, (subtasks) =>
        subtasks.map((subtask) => (subtask.id === tempId ? saved : subtask)),
      ),
    onError: (error, { tempId }) => {
      logTaskError('add subtask', error);
      setSubtasks(queryClient, projectId, taskId, (subtasks) => subtasks.filter((subtask) => subtask.id !== tempId));
    },
    onSettled: () => afterSubtaskChange(queryClient, projectId, taskId),
  });
}

export function useToggleSubtask(projectId: string, taskId: string) {
  const queryClient = useQueryClient();

  const setDone = (id: string, done: boolean) =>
    setSubtasks(queryClient, projectId, taskId, (subtasks) =>
      subtasks.map((subtask) => (subtask.id === id ? { ...subtask, done } : subtask)),
    );

  return useMutation({
    mutationKey: subtasksMutationKey(taskId),
    mutationFn: async ({ id, done }: { id: string; done: boolean }): Promise<void> => {
      const { data, error } = await supabase.from('subtasks').update({ done }).eq('id', id).select('id');
      if (error) throw error;
      if (data.length === 0) throw new TaskUnavailableError();
    },
    onMutate: async ({ id, done }) => {
      await queryClient.cancelQueries({ queryKey: taskKey(projectId, taskId) });
      setDone(id, done);
    },
    onError: (error, { id, done }) => {
      logTaskError('toggle subtask', error);
      setDone(id, !done);
    },
    onSettled: () => afterSubtaskChange(queryClient, projectId, taskId),
  });
}

export function useDeleteSubtask(projectId: string, taskId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationKey: subtasksMutationKey(taskId),
    // A subtask that someone else already deleted counts as deleted.
    mutationFn: async (id: string): Promise<void> => {
      const { error } = await supabase.from('subtasks').delete().eq('id', id);
      if (error) throw error;
    },
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey: taskKey(projectId, taskId) });
      const subtasks = queryClient.getQueryData<Task | null>(taskKey(projectId, taskId))?.subtasks ?? [];
      const index = subtasks.findIndex((subtask) => subtask.id === id);
      setSubtasks(queryClient, projectId, taskId, (current) => current.filter((subtask) => subtask.id !== id));
      return index === -1 ? undefined : { removed: subtasks[index], index };
    },
    onError: (error, _id, context) => {
      logTaskError('delete subtask', error);
      if (!context) return;
      setSubtasks(queryClient, projectId, taskId, (current) => [
        ...current.slice(0, context.index),
        context.removed,
        ...current.slice(context.index),
      ]);
    },
    onSettled: () => afterSubtaskChange(queryClient, projectId, taskId),
  });
}
