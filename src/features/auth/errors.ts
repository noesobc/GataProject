import { isAuthError, isAuthRetryableFetchError, isAuthWeakPasswordError } from '@supabase/supabase-js';

export type AuthErrorKey =
  | 'invalidCredentials'
  | 'emailTaken'
  | 'weakPassword'
  | 'invalidEmail'
  | 'tooManyRequests'
  | 'network'
  | 'unknown';

const TOO_MANY_REQUESTS = 429;

// React Native's fetch rejects with this TypeError when there is no connection.
function isNetworkFailure(error: unknown): boolean {
  return error instanceof TypeError && /network request failed|failed to fetch/i.test(error.message);
}

export function authErrorKey(error: unknown): AuthErrorKey {
  if (isAuthRetryableFetchError(error) || isNetworkFailure(error)) return 'network';
  if (isAuthWeakPasswordError(error)) return 'weakPassword';
  if (!isAuthError(error)) return 'unknown';

  switch (error.code) {
    case 'invalid_credentials':
      return 'invalidCredentials';
    case 'user_already_exists':
    case 'email_exists':
      return 'emailTaken';
    case 'weak_password':
      return 'weakPassword';
    case 'email_address_invalid':
      return 'invalidEmail';
  }

  // Every Auth rate limit (requests, e-mails sent...) answers 429, each with its own code.
  if (error.status === TOO_MANY_REQUESTS) return 'tooManyRequests';
  return 'unknown';
}

// Development only. Logs the error code and status, never the message or what the user typed.
export function logAuthError(action: string, error: unknown): void {
  if (!__DEV__) return;
  const details = typeof error === 'object' && error !== null ? (error as { code?: unknown; status?: unknown }) : {};
  const name = error instanceof Error ? error.name : typeof error;
  console.log(`[auth] ${action} failed: ${name} code=${String(details.code ?? '-')} status=${String(details.status ?? '-')}`);
}
