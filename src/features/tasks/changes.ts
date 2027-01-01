import { cleanTask, type TaskFormValues, type TaskInput } from '@/features/tasks/validation';

// The columns the user changed since `base`, the values the form was loaded with.
// Saving only these keeps what another member edited at the same time in the other columns.
export function changedTaskFields(base: TaskFormValues, current: TaskFormValues): Partial<TaskInput> {
  const before = cleanTask(base);
  const after = cleanTask(current);
  const changes: Partial<TaskInput> = {};
  for (const key of Object.keys(after) as (keyof TaskInput)[]) {
    if (after[key] !== before[key]) Object.assign(changes, { [key]: after[key] });
  }
  return changes;
}

export function hasTaskChanges(base: TaskFormValues, current: TaskFormValues): boolean {
  return Object.keys(changedTaskFields(base, current)).length > 0;
}

// Also counts the text written in the new subtask field but not added yet: leaving would lose it.
export function hasUnsavedChanges(base: TaskFormValues, current: TaskFormValues, pendingSubtask: string): boolean {
  return hasTaskChanges(base, current) || pendingSubtask.trim().length > 0;
}
