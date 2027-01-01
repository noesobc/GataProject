export type TaskStatus = 'todo' | 'doing' | 'done';

export const taskStatuses: readonly TaskStatus[] = ['todo', 'doing', 'done'];

// The database only allows the three states; anything else would be a bug, shown as "todo".
export function toTaskStatus(value: string): TaskStatus {
  return value === 'doing' || value === 'done' ? value : 'todo';
}
