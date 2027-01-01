import { AuthApiError, AuthRetryableFetchError, AuthWeakPasswordError } from '@supabase/supabase-js';

import { authErrorKey } from './errors';

describe('authErrorKey', () => {
  it('recognises a wrong e-mail or password', () => {
    expect(authErrorKey(new AuthApiError('Invalid login credentials', 400, 'invalid_credentials'))).toBe(
      'invalidCredentials',
    );
  });

  it('recognises an e-mail that is already registered', () => {
    expect(authErrorKey(new AuthApiError('User already registered', 422, 'user_already_exists'))).toBe('emailTaken');
    expect(authErrorKey(new AuthApiError('Email exists', 422, 'email_exists'))).toBe('emailTaken');
  });

  it('recognises a weak or short password', () => {
    expect(authErrorKey(new AuthWeakPasswordError('Password is too short', 422, ['length']))).toBe('weakPassword');
    expect(authErrorKey(new AuthApiError('Weak password', 422, 'weak_password'))).toBe('weakPassword');
  });

  it('recognises an invalid e-mail and too many attempts', () => {
    expect(authErrorKey(new AuthApiError('Invalid email', 400, 'email_address_invalid'))).toBe('invalidEmail');
    expect(authErrorKey(new AuthApiError('Rate limit', 429, 'over_request_rate_limit'))).toBe('tooManyRequests');
  });

  it('treats any rate limit as too many attempts', () => {
    expect(authErrorKey(new AuthApiError('Email rate limit', 429, 'over_email_send_rate_limit'))).toBe(
      'tooManyRequests',
    );
    expect(authErrorKey(new AuthApiError('Rate limit', 429, undefined))).toBe('tooManyRequests');
  });

  it('recognises a missing connection', () => {
    expect(authErrorKey(new AuthRetryableFetchError('Network request failed', 0))).toBe('network');
    expect(authErrorKey(new TypeError('Network request failed'))).toBe('network');
  });

  it('falls back to unknown for anything else', () => {
    expect(authErrorKey(new AuthApiError('Something', 500, 'unexpected_failure'))).toBe('unknown');
    expect(authErrorKey(new Error('Boom'))).toBe('unknown');
    expect(authErrorKey(undefined)).toBe('unknown');
  });
});
