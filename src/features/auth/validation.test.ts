import {
  cleanSignIn,
  cleanSignUp,
  NAME_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
  validateName,
  validateSignIn,
  validateSignUp,
} from './validation';

describe('cleanSignIn and cleanSignUp', () => {
  it('trims the e-mail and the name but not the password', () => {
    expect(cleanSignUp({ name: '  Ana Popescu ', email: ' ana@example.com  ', password: ' secret ' })).toEqual({
      name: 'Ana Popescu',
      email: 'ana@example.com',
      password: ' secret ',
    });
    expect(cleanSignIn({ email: '\tana@example.com\n', password: ' p ' })).toEqual({
      email: 'ana@example.com',
      password: ' p ',
    });
  });
});

describe('validateSignIn', () => {
  it('accepts a valid e-mail and any non-empty password', () => {
    expect(validateSignIn({ email: 'ana@example.com', password: '1' })).toEqual({});
  });

  it('requires both fields', () => {
    expect(validateSignIn({ email: '   ', password: '' })).toEqual({ email: 'required', password: 'required' });
  });

  it('rejects a malformed e-mail', () => {
    expect(validateSignIn({ email: 'ana@example', password: 'secret' })).toEqual({ email: 'invalidEmail' });
    expect(validateSignIn({ email: 'ana example.com', password: 'secret' })).toEqual({ email: 'invalidEmail' });
  });

  it('accepts an e-mail with spaces around it', () => {
    expect(validateSignIn({ email: '  ana@example.com ', password: 'secret' })).toEqual({});
  });
});

describe('validateSignUp', () => {
  const valid = { name: 'Ana', email: 'ana@example.com', password: 'a'.repeat(PASSWORD_MIN_LENGTH) };

  it('accepts valid values', () => {
    expect(validateSignUp(valid)).toEqual({});
  });

  it('requires every field', () => {
    expect(validateSignUp({ name: ' ', email: '', password: '' })).toEqual({
      name: 'required',
      email: 'required',
      password: 'required',
    });
  });

  it('rejects a password shorter than the minimum', () => {
    expect(validateSignUp({ ...valid, password: 'a'.repeat(PASSWORD_MIN_LENGTH - 1) })).toEqual({
      password: 'passwordTooShort',
    });
  });

  it('counts spaces in the password', () => {
    expect(validateSignUp({ ...valid, password: ' '.repeat(PASSWORD_MIN_LENGTH) })).toEqual({});
  });
});

describe('validateName', () => {
  it('accepts a name up to the maximum length after trimming', () => {
    expect(validateName(` ${'a'.repeat(NAME_MAX_LENGTH)} `)).toBeUndefined();
  });

  it('rejects an empty or too long name', () => {
    expect(validateName('   ')).toBe('required');
    expect(validateName('a'.repeat(NAME_MAX_LENGTH + 1))).toBe('nameTooLong');
  });
});
