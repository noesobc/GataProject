export type TaskStatus = 'todo' | 'doing' | 'done';

export const taskStatuses: readonly TaskStatus[] = ['todo', 'doing', 'done'];

// The database only allows the three states; anything else would be a bug, shown as "todo".
export function toTaskStatus(value: string): TaskStatus {
  return value === 'doing' || value === 'done' ? value : 'todo';
}

// Tapping the mark: todo, doing, done, then back to todo.
export function nextStatus(status: TaskStatus): TaskStatus {
  if (status === 'todo') return 'doing';
  if (status === 'doing') return 'done';
  return 'todo';
}
