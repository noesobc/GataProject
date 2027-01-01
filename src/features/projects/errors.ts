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

function field(error: unknown, name: 'code' | 'message'): string {
  if (typeof error !== 'object' || error === null) return '';
  const value = (error as Record<string, unknown>)[name];
  return typeof value === 'string' ? value : '';
}

export function projectErrorKey(error: unknown): ProjectErrorKey {
  if (error instanceof ProjectUnavailableError) return 'unavailable';
  if (field(error, 'code') === NO_DATA_FOUND) return 'invalidCode';
  // supabase-js turns a failed fetch into an error whose message keeps the TypeError text.
  if (/network request failed|failed to fetch/i.test(field(error, 'message'))) return 'network';
  return 'unknown';
}

// Development only. Logs the error code, never the message or what the user typed.
export function logProjectError(action: string, error: unknown): void {
  if (!__DEV__) return;
  const name = error instanceof Error ? error.name : typeof error;
  console.log(`[projects] ${action} failed: ${name} code=${field(error, 'code') || '-'}`);
}
