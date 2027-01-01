import { plural } from '@/features/plural';
import type { TaskStatus } from '@/features/tasks/status';
import { strings } from '@/strings';

export type TaskCounts = Record<TaskStatus, number>;

export function countTasks(tasks: readonly { status: string }[]): TaskCounts {
  const counts: TaskCounts = { todo: 0, doing: 0, done: 0 };
  for (const { status } of tasks) {
    if (status === 'todo' || status === 'doing' || status === 'done') counts[status] += 1;
  }
  return counts;
}

// "7 din 12 sarcini gata", "7 din 20 de sarcini gata", or "Nicio sarcină încă".
export function progressLabel({ todo, doing, done }: TaskCounts): string {
  const total = todo + doing + done;
  if (total === 0) return strings.projects.noTasks;
  return strings.projects.progress(done, plural(total, strings.plurals.tasks));
}
