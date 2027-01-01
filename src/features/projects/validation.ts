import type { projectColors } from '@/theme';

// Same limits as the checks on public.projects.
export const PROJECT_NAME_MAX_LENGTH = 80;
export const PROJECT_DESCRIPTION_MAX_LENGTH = 500;
export const INVITE_CODE_LENGTH = 6;

export type ProjectColor = keyof typeof projectColors;

export type ProjectFieldError = 'required' | 'nameTooLong' | 'descriptionTooLong';
export type InviteCodeError = 'required' | 'invalidCode';

// What the form holds. dueDate is a "YYYY-MM-DD" string or null.
export type ProjectFormValues = {
  name: string;
  description: string;
  dueDate: string | null;
  color: ProjectColor;
};

// What is sent to the database.
export type ProjectInput = {
  name: string;
  description: string | null;
  due_date: string | null;
  color: ProjectColor;
};

export type ProjectFieldErrors = Partial<Record<'name' | 'description', ProjectFieldError>>;

export function validateProject(values: ProjectFormValues): ProjectFieldErrors {
  const errors: ProjectFieldErrors = {};
  const name = values.name.trim();
  if (name.length === 0) errors.name = 'required';
  else if (name.length > PROJECT_NAME_MAX_LENGTH) errors.name = 'nameTooLong';
  if (values.description.trim().length > PROJECT_DESCRIPTION_MAX_LENGTH) errors.description = 'descriptionTooLong';
  return errors;
}

// An empty description is stored as null, not as an empty string.
export function cleanProject(values: ProjectFormValues): ProjectInput {
  const description = values.description.trim();
  return {
    name: values.name.trim(),
    description: description.length > 0 ? description : null,
    due_date: values.dueDate,
    color: values.color,
  };
}

// The same cleaning the join_project function does: no spaces, uppercase.
export function normalizeInviteCode(code: string): string {
  return code.replace(/\s/g, '').toUpperCase();
}

export function validateInviteCode(code: string): InviteCodeError | undefined {
  const normalized = normalizeInviteCode(code);
  if (normalized.length === 0) return 'required';
  if (normalized.length !== INVITE_CODE_LENGTH || !/^[A-Z0-9]+$/.test(normalized)) return 'invalidCode';
  return undefined;
}
