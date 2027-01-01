import { useQueryClient, type QueryClient } from '@tanstack/react-query';
import { useSyncExternalStore } from 'react';

import { projectsKey } from '@/features/projects/useProjects';
import { logTaskError, taskErrorKey, TaskUnavailableError, type TaskErrorKey } from '@/features/tasks/errors';
import { taskDetailsKey, taskKey, tasksKey } from '@/features/tasks/keys';
import type { Task, TaskListItem } from '@/features/tasks/queries';
import { nextStatus, type TaskStatus } from '@/features/tasks/status';
import { TaskStatusQueue } from '@/features/tasks/statusQueue';
import { supabase } from '@/lib/supabase';

// One queue per project, kept outside any screen: a change still reaches the server
// when the user taps and moves to another tab straight away.
const queues = new Map<string, TaskStatusQueue>();

// The last failed change of each project, shown above the list until a change works.
const failures = new Map<string, TaskErrorKey>();
const listeners = new Set<() => void>();

function setFailure(projectId: string, key: TaskErrorKey | undefined) {
  if (failures.get(projectId) === key) return;
  if (key) failures.set(projectId, key);
  else failures.delete(projectId);
  listeners.forEach((listener) => listener());
}

function showStatus(queryClient: QueryClient, projectId: string, taskId: string, status: TaskStatus) {
  queryClient.setQueryData<TaskListItem[]>(tasksKey(projectId), (tasks) =>
    tasks?.map((task) => (task.id === taskId ? { ...task, status } : task)),
  );
  queryClient.setQueryData<Task | null>(taskKey(projectId, taskId), (task) => (task ? { ...task, status } : task));
}

async function sendStatus(taskId: string, status: TaskStatus): Promise<void> {
  const { data, error } = await supabase.from('tasks').update({ status }).eq('id', taskId).select('id');
  if (error) throw error;
  if (data.length === 0) throw new TaskUnavailableError();
}

function queueFor(queryClient: QueryClient, projectId: string): TaskStatusQueue {
  let queue = queues.get(projectId);
  if (!queue) {
    queue = new TaskStatusQueue({
      send: sendStatus,
      onSaved: () => setFailure(projectId, undefined),
      onFailed: (taskId, confirmed, error) => {
        logTaskError('change status', error);
        showStatus(queryClient, projectId, taskId, confirmed);
        setFailure(projectId, taskErrorKey(error));
      },
      // Reloading earlier could bring back a status that is still on its way. This reload also
      // removes a task that no longer exists and updates the progress on the project card.
      onIdle: () => {
        void queryClient.invalidateQueries({ queryKey: tasksKey(projectId) });
        void queryClient.invalidateQueries({ queryKey: taskDetailsKey(projectId) });
        void queryClient.invalidateQueries({ queryKey: projectsKey });
      },
    });
    queues.set(projectId, queue);
  }
  return queue;
}

// Applies the statuses still on their way to freshly loaded tasks.
export function withWantedStatuses(projectId: string, tasks: TaskListItem[]): TaskListItem[] {
  const queue = queues.get(projectId);
  if (!queue?.hasPending()) return tasks;
  return tasks.map((task) => ({ ...task, status: queue.wantedStatus(task.id) ?? task.status }));
}

export function withWantedStatus(projectId: string, task: Task | null): Task | null {
  const wanted = task ? queues.get(projectId)?.wantedStatus(task.id) : undefined;
  return task && wanted ? { ...task, status: wanted } : task;
}

// Moves a task to its next status at once and saves it in the background.
export function useCycleTaskStatus(projectId: string) {
  const queryClient = useQueryClient();

  return (taskId: string, shown: TaskStatus) => {
    const queue = queueFor(queryClient, projectId);
    const current = queue.wantedStatus(taskId) ?? shown;
    const wanted = nextStatus(current);
    // A reload already on its way would bring back the old status.
    void queryClient.cancelQueries({ queryKey: tasksKey(projectId) });
    void queryClient.cancelQueries({ queryKey: taskKey(projectId, taskId) });
    showStatus(queryClient, projectId, taskId, wanted);
    queue.change(taskId, current, wanted);
  };
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

// Why the last status change of the project failed, until a later change works.
export function useTaskStatusFailure(projectId: string): TaskErrorKey | undefined {
  return useSyncExternalStore(subscribe, () => failures.get(projectId));
}

// After signing out: forgets the changes on the way and the messages.
export function clearTaskStatusChanges(): void {
  queues.forEach((queue) => queue.clear());
  queues.clear();
  failures.clear();
  listeners.forEach((listener) => listener());
}
