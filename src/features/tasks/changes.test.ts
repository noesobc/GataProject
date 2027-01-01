import { changedTaskFields, hasTaskChanges, hasUnsavedChanges } from './changes';
import { emptyTaskValues, type TaskFormValues } from './validation';

const base: TaskFormValues = {
  title: 'Conectează senzorul',
  status: 'doing',
  assigneeId: 'user-1',
  dueDate: '2026-12-31',
  description: 'Senzorul trimite temperatura.',
};

describe('changedTaskFields', () => {
  it('returns nothing when nothing changed', () => {
    expect(changedTaskFields(base, { ...base })).toEqual({});
    expect(hasTaskChanges(base, { ...base })).toBe(false);
  });

  it('returns only the changed columns, with their database names', () => {
    expect(changedTaskFields(base, { ...base, status: 'done' })).toEqual({ status: 'done' });
    expect(changedTaskFields(base, { ...base, assigneeId: 'user-2', dueDate: '2027-01-09' })).toEqual({
      assignee_id: 'user-2',
      due_date: '2027-01-09',
    });
  });

  it('sends null when the assignee or the due date is removed', () => {
    expect(changedTaskFields(base, { ...base, assigneeId: null, dueDate: null })).toEqual({
      assignee_id: null,
      due_date: null,
    });
  });

  it('ignores changes that only add spaces around the text', () => {
    expect(changedTaskFields(base, { ...base, title: ` ${base.title}  `, description: `${base.description} ` })).toEqual({});
  });

  it('sends the cleaned text', () => {
    expect(changedTaskFields(base, { ...base, title: ' Lipește firele ', description: '   ' })).toEqual({
      title: 'Lipește firele',
      description: null,
    });
  });

  it('counts a new task as changed once any field has a value', () => {
    expect(hasTaskChanges(emptyTaskValues, { ...emptyTaskValues })).toBe(false);
    expect(hasTaskChanges(emptyTaskValues, { ...emptyTaskValues, title: '  ' })).toBe(false);
    expect(hasTaskChanges(emptyTaskValues, { ...emptyTaskValues, title: 'T' })).toBe(true);
    expect(hasTaskChanges(emptyTaskValues, { ...emptyTaskValues, status: 'doing' })).toBe(true);
  });
});

describe('hasUnsavedChanges', () => {
  it('counts text in the new subtask field as a change, even with no other change', () => {
    expect(hasUnsavedChanges(base, { ...base }, 'Lipește firele')).toBe(true);
  });

  it('ignores a subtask field with only spaces', () => {
    expect(hasUnsavedChanges(base, { ...base }, '')).toBe(false);
    expect(hasUnsavedChanges(base, { ...base }, '   ')).toBe(false);
  });

  it('still counts the changed fields', () => {
    expect(hasUnsavedChanges(base, { ...base, status: 'done' }, '')).toBe(true);
  });
});
