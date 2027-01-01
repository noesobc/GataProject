// Same limits as the database (profiles.name) and the Supabase Auth default.
export const NAME_MAX_LENGTH = 80;
export const PASSWORD_MIN_LENGTH = 6;

export type FieldError = 'required' | 'invalidEmail' | 'passwordTooShort' | 'nameTooLong';
export type AuthField = 'name' | 'email' | 'password';
export type FieldErrors = Partial<Record<AuthField, FieldError>>;

export type SignInValues = { email: string; password: string };
export type SignUpValues = SignInValues & { name: string };

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Spaces around the e-mail and the name are removed; the password is sent as typed.
export function cleanSignIn(values: SignInValues): SignInValues {
  return { email: values.email.trim(), password: values.password };
}

export function cleanSignUp(values: SignUpValues): SignUpValues {
  return { ...cleanSignIn(values), name: values.name.trim() };
}

export function validateName(name: string): FieldError | undefined {
  const trimmed = name.trim();
  if (trimmed.length === 0) return 'required';
  if (trimmed.length > NAME_MAX_LENGTH) return 'nameTooLong';
  return undefined;
}

function validateEmail(email: string): FieldError | undefined {
  const trimmed = email.trim();
  if (trimmed.length === 0) return 'required';
  if (!EMAIL_PATTERN.test(trimmed)) return 'invalidEmail';
  return undefined;
}

function withoutEmpty(errors: FieldErrors): FieldErrors {
  return Object.fromEntries(Object.entries(errors).filter(([, error]) => error !== undefined));
}

export function validateSignIn(values: SignInValues): FieldErrors {
  return withoutEmpty({
    email: validateEmail(values.email),
    password: values.password.length === 0 ? 'required' : undefined,
  });
}

export function validateSignUp(values: SignUpValues): FieldErrors {
  let password: FieldError | undefined;
  if (values.password.length === 0) password = 'required';
  else if (values.password.length < PASSWORD_MIN_LENGTH) password = 'passwordTooShort';

  return withoutEmpty({
    name: validateName(values.name),
    email: validateEmail(values.email),
    password,
  });
}
