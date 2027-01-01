import { strings } from '@/strings';

function field(error: unknown, name: 'code' | 'message'): string {
  if (typeof error !== 'object' || error === null) return '';
  const value = (error as Record<string, unknown>)[name];
  return typeof value === 'string' ? value : '';
}

// The Postgres or PostgREST code of a Supabase error ("22P02", "PGRST116"...), or ''.
export function errorCode(error: unknown): string {
  return field(error, 'code');
}

// supabase-js turns a failed fetch into an error whose message keeps the TypeError text.
export function isNetworkError(error: unknown): boolean {
  return /network request failed|failed to fetch/i.test(field(error, 'message'));
}

// The sentence under the title of a list that did not load.
export function loadErrorMessage(error: unknown): string {
  return isNetworkError(error) ? strings.common.loadErrorNetwork : strings.common.loadErrorOther;
}

// Development only. Logs the error code, never the message or what the user typed.
export function logError(area: string, action: string, error: unknown): void {
  if (!__DEV__) return;
  const name = error instanceof Error ? error.name : typeof error;
  console.log(`[${area}] ${action} failed: ${name} code=${errorCode(error) || '-'}`);
}
