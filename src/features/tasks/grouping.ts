import type { TaskStatus } from '@/features/tasks/status';

export type TaskFilter = 'all' | 'mine';

// The fields the list and the board need to sort, filter and group.
type Groupable = { status: TaskStatus; dueDate: string | null; createdAt: string; assigneeId: string | null };

export type TaskGroup<T> = { status: TaskStatus; tasks: T[] };

// The list starts with what is moving; the board follows the flow of the work.
const listOrder: readonly TaskStatus[] = ['doing', 'todo', 'done'];
const boardOrder: readonly TaskStatus[] = ['todo', 'doing', 'done'];

// Sooner due dates first, tasks without a date last, then the oldest first.
// Dates are "YYYY-MM-DD" and timestamps ISO strings, so comparing the text compares the time.
export function sortTasks<T extends Groupable>(tasks: readonly T[]): T[] {
  return [...tasks].sort((a, b) => {
    if (a.dueDate !== b.dueDate) {
      if (a.dueDate === null) return 1;
      if (b.dueDate === null) return -1;
      return a.dueDate < b.dueDate ? -1 : 1;
    }
    if (a.createdAt === b.createdAt) return 0;
    return a.createdAt < b.createdAt ? -1 : 1;
  });
}

export function filterTasks<T extends Groupable>(tasks: readonly T[], filter: TaskFilter, userId: string): T[] {
  return filter === 'mine' ? tasks.filter((task) => task.assigneeId === userId) : [...tasks];
}

function group<T extends Groupable>(tasks: readonly T[], order: readonly TaskStatus[]): TaskGroup<T>[] {
  const sorted = sortTasks(tasks);
  return order.map((status) => ({ status, tasks: sorted.filter((task) => task.status === status) }));
}

// În lucru, De făcut and Gata, leaving out the empty groups.
export function listGroups<T extends Groupable>(tasks: readonly T[]): TaskGroup<T>[] {
  return group(tasks, listOrder).filter(({ tasks: inGroup }) => inGroup.length > 0);
}

// De făcut, În lucru and Gata, always the three columns.
export function boardColumns<T extends Groupable>(tasks: readonly T[]): TaskGroup<T>[] {
  return group(tasks, boardOrder);
}
