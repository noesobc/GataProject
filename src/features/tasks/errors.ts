import { projectErrorKey } from '@/features/projects/errors';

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

function code(error: unknown): string {
  if (typeof error !== 'object' || error === null) return '';
  const value = (error as Record<string, unknown>).code;
  return typeof value === 'string' ? value : '';
}

export function taskErrorKey(error: unknown): TaskErrorKey {
  if (error instanceof TaskUnavailableError) return 'unavailable';
  if (code(error) === FOREIGN_KEY_VIOLATION) return 'assigneeNotMember';
  if (code(error) === INSUFFICIENT_PRIVILEGE) return 'unavailable';
  return projectErrorKey(error) === 'network' ? 'network' : 'unknown';
}

// Development only. Logs the error code, never the message or what the user typed.
export function logTaskError(action: string, error: unknown): void {
  if (!__DEV__) return;
  const name = error instanceof Error ? error.name : typeof error;
  console.log(`[tasks] ${action} failed: ${name} code=${code(error) || '-'}`);
}
