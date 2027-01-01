import { errorCode, isNetworkError, logError } from '@/features/errors';

export type ProjectErrorKey = 'invalidCode' | 'unavailable' | 'network' | 'unknown';

// Raised by join_project when no project has the code.
const NO_DATA_FOUND = 'P0002';

// The project was deleted, or the user is no longer a member, so RLS hid the row.
export class ProjectUnavailableError extends Error {
  constructor() {
    super('Project not found or not a member');
    this.name = 'ProjectUnavailableError';
  }
}

export function projectErrorKey(error: unknown): ProjectErrorKey {
  if (error instanceof ProjectUnavailableError) return 'unavailable';
  if (errorCode(error) === NO_DATA_FOUND) return 'invalidCode';
  if (isNetworkError(error)) return 'network';
  return 'unknown';
}

export function logProjectError(action: string, error: unknown): void {
  logError('projects', action, error);
}
