import type { TaskStatus } from '@/features/tasks/status';

// Same limits as the checks on public.tasks and public.subtasks.
export const TASK_TITLE_MAX_LENGTH = 200;
export const TASK_DESCRIPTION_MAX_LENGTH = 2000;
export const SUBTASK_TITLE_MAX_LENGTH = 200;

export type TaskFieldError = 'required' | 'titleTooLong' | 'taskDescriptionTooLong';
export type SubtaskTitleError = 'required' | 'subtaskTooLong';

// What the form holds. dueDate is a "YYYY-MM-DD" string or null.
export type TaskFormValues = {
  title: string;
  status: TaskStatus;
  assigneeId: string | null;
  dueDate: string | null;
  description: string;
};

// What is sent to the database.
export type TaskInput = {
  title: string;
  status: TaskStatus;
  assignee_id: string | null;
  due_date: string | null;
  description: string | null;
};

export type TaskFieldErrors = Partial<Record<'title' | 'description', TaskFieldError>>;

export const emptyTaskValues: TaskFormValues = {
  title: '',
  status: 'todo',
  assigneeId: null,
  dueDate: null,
  description: '',
};

export function validateTask(values: TaskFormValues): TaskFieldErrors {
  const errors: TaskFieldErrors = {};
  const title = values.title.trim();
  if (title.length === 0) errors.title = 'required';
  else if (title.length > TASK_TITLE_MAX_LENGTH) errors.title = 'titleTooLong';
  if (values.description.trim().length > TASK_DESCRIPTION_MAX_LENGTH) errors.description = 'taskDescriptionTooLong';
  return errors;
}

// An empty description is stored as null, not as an empty string.
export function cleanTask(values: TaskFormValues): TaskInput {
  const description = values.description.trim();
  return {
    title: values.title.trim(),
    status: values.status,
    assignee_id: values.assigneeId,
    due_date: values.dueDate,
    description: description.length > 0 ? description : null,
  };
}

export function validateSubtaskTitle(title: string): SubtaskTitleError | undefined {
  const trimmed = title.trim();
  if (trimmed.length === 0) return 'required';
  if (trimmed.length > SUBTASK_TITLE_MAX_LENGTH) return 'subtaskTooLong';
  return undefined;
}
