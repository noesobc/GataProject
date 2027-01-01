import { errorCode, isNetworkError, logError } from '@/features/errors';

export type TaskErrorKey = 'assigneeNotMember' | 'unavailable' | 'network' | 'unknown';

// tasks.assignee_id points to project_members: the chosen person left the project.
const FOREIGN_KEY_VIOLATION = '23503';
// RLS refused the insert: the user is no longer a member of the project.
const INSUFFICIENT_PRIVILEGE = '42501';

// The task was deleted, or the user is no longer a member, so RLS hid the row.
export class TaskUnavailableError extends Error {
  constructor() {
    super('Task not found or not a member');
    this.name = 'TaskUnavailableError';
  }
}

export function taskErrorKey(error: unknown): TaskErrorKey {
  if (error instanceof TaskUnavailableError) return 'unavailable';
  if (errorCode(error) === FOREIGN_KEY_VIOLATION) return 'assigneeNotMember';
  if (errorCode(error) === INSUFFICIENT_PRIVILEGE) return 'unavailable';
  return isNetworkError(error) ? 'network' : 'unknown';
}

export function logTaskError(action: string, error: unknown): void {
  logError('tasks', action, error);
}
