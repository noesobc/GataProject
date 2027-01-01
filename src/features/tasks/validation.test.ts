import {
  cleanTask,
  emptyTaskValues,
  SUBTASK_TITLE_MAX_LENGTH,
  TASK_DESCRIPTION_MAX_LENGTH,
  TASK_TITLE_MAX_LENGTH,
  validateSubtaskTitle,
  validateTask,
  type TaskFormValues,
} from './validation';

const valid: TaskFormValues = { ...emptyTaskValues, title: 'Conectează senzorul' };

describe('validateTask', () => {
  it('accepts a title alone', () => {
    expect(validateTask(valid)).toEqual({});
  });

  it('requires a title that is not only spaces', () => {
    expect(validateTask({ ...valid, title: '' })).toEqual({ title: 'required' });
    expect(validateTask({ ...valid, title: '   ' })).toEqual({ title: 'required' });
  });

  it('limits the title to 200 characters after trimming', () => {
    expect(validateTask({ ...valid, title: ` ${'a'.repeat(TASK_TITLE_MAX_LENGTH)} ` })).toEqual({});
    expect(validateTask({ ...valid, title: 'a'.repeat(TASK_TITLE_MAX_LENGTH + 1) })).toEqual({ title: 'titleTooLong' });
  });

  it('limits the description to 2000 characters', () => {
    expect(validateTask({ ...valid, description: 'd'.repeat(TASK_DESCRIPTION_MAX_LENGTH) })).toEqual({});
    expect(validateTask({ ...valid, description: 'd'.repeat(TASK_DESCRIPTION_MAX_LENGTH + 1) })).toEqual({
      description: 'taskDescriptionTooLong',
    });
  });

  it('does not require the state, the assignee or the due date', () => {
    expect(validateTask({ ...valid, status: 'done', assigneeId: null, dueDate: null })).toEqual({});
  });
});

describe('cleanTask', () => {
  it('trims the text and stores an empty description as null', () => {
    expect(cleanTask({ ...valid, title: '  Lipește firele ', description: '  ' })).toEqual({
      title: 'Lipește firele',
      status: 'todo',
      assignee_id: null,
      due_date: null,
      description: null,
    });
  });

  it('keeps the state, the assignee, the due date and the description', () => {
    expect(
      cleanTask({ title: 'Scrie capitolul 2', status: 'doing', assigneeId: 'user-1', dueDate: '2027-01-09', description: ' Surse ' }),
    ).toEqual({
      title: 'Scrie capitolul 2',
      status: 'doing',
      assignee_id: 'user-1',
      due_date: '2027-01-09',
      description: 'Surse',
    });
  });
});

describe('validateSubtaskTitle', () => {
  it('accepts a title and ignores surrounding spaces', () => {
    expect(validateSubtaskTitle(' Citește prima valoare ')).toBeUndefined();
  });

  it('requires a title that is not only spaces', () => {
    expect(validateSubtaskTitle('')).toBe('required');
    expect(validateSubtaskTitle('   ')).toBe('required');
  });

  it('limits the title to 200 characters', () => {
    expect(validateSubtaskTitle('s'.repeat(SUBTASK_TITLE_MAX_LENGTH))).toBeUndefined();
    expect(validateSubtaskTitle('s'.repeat(SUBTASK_TITLE_MAX_LENGTH + 1))).toBe('subtaskTooLong');
  });
});
