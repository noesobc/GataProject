import { isAuthApiError, isAuthError, isAuthRetryableFetchError, isAuthWeakPasswordError } from '@supabase/supabase-js';

export type AuthErrorKey =
  | 'invalidCredentials'
  | 'emailTaken'
  | 'weakPassword'
  | 'invalidEmail'
  | 'tooManyRequests'
  | 'network'
  | 'unknown';

// React Native's fetch rejects with this TypeError when there is no connection.
function isNetworkFailure(error: unknown): boolean {
  return error instanceof TypeError && /network request failed|failed to fetch/i.test(error.message);
}

export function authErrorKey(error: unknown): AuthErrorKey {
  if (isAuthRetryableFetchError(error) || isNetworkFailure(error)) return 'network';
  if (isAuthWeakPasswordError(error)) return 'weakPassword';

  if (isAuthApiError(error) || isAuthError(error)) {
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
      case 'over_request_rate_limit':
        return 'tooManyRequests';
    }
  }

  return 'unknown';
}
