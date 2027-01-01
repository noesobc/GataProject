import { useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query';

import { projectsKey } from '@/features/projects/useProjects';
import { logTaskError, TaskUnavailableError } from '@/features/tasks/errors';
import { taskKey, tasksKey } from '@/features/tasks/keys';
import { fetchTask, fetchTasks, type Subtask, type Task } from '@/features/tasks/queries';
import { withWantedStatus, withWantedStatuses } from '@/features/tasks/useTaskStatus';
import type { TaskInput } from '@/features/tasks/validation';
import { supabase } from '@/lib/supabase';

export type { Subtask, Task, TaskListItem } from '@/features/tasks/queries';

export { taskKey, tasksKey } from '@/features/tasks/keys';
const subtasksMutationKey = (taskId: string) => ['subtasks', taskId] as const;

export function useTasks(projectId: string) {
  return useQuery({
    queryKey: tasksKey(projectId),
    // A reload while a status change is on the way must not show the old status again.
    queryFn: async () => withWantedStatuses(projectId, await fetchTasks(supabase, projectId)),
  });
}

export function useTask(projectId: string, taskId: string) {
  return useQuery({
    queryKey: taskKey(projectId, taskId),
    queryFn: async () => withWantedStatus(projectId, await fetchTask(supabase, projectId, taskId)),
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
