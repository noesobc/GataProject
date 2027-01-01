import {
  cleanProject,
  normalizeInviteCode,
  PROJECT_DESCRIPTION_MAX_LENGTH,
  PROJECT_NAME_MAX_LENGTH,
  validateInviteCode,
  validateProject,
  type ProjectFormValues,
} from './validation';

const valid: ProjectFormValues = { name: 'Stație meteo IoT', description: '', dueDate: null, color: 'sky' };

describe('validateProject', () => {
  it('accepts a name and a color alone', () => {
    expect(validateProject(valid)).toEqual({});
  });

  it('requires a name that is not only spaces', () => {
    expect(validateProject({ ...valid, name: '' })).toEqual({ name: 'required' });
    expect(validateProject({ ...valid, name: '   ' })).toEqual({ name: 'required' });
  });

  it('limits the name to 80 characters after trimming', () => {
    expect(validateProject({ ...valid, name: 'a'.repeat(PROJECT_NAME_MAX_LENGTH) })).toEqual({});
    expect(validateProject({ ...valid, name: ` ${'a'.repeat(PROJECT_NAME_MAX_LENGTH)} ` })).toEqual({});
    expect(validateProject({ ...valid, name: 'a'.repeat(PROJECT_NAME_MAX_LENGTH + 1) })).toEqual({ name: 'nameTooLong' });
  });

  it('limits the description to 500 characters', () => {
    expect(validateProject({ ...valid, description: 'd'.repeat(PROJECT_DESCRIPTION_MAX_LENGTH) })).toEqual({});
    expect(validateProject({ ...valid, description: 'd'.repeat(PROJECT_DESCRIPTION_MAX_LENGTH + 1) })).toEqual({
      description: 'descriptionTooLong',
    });
  });

  it('reports both fields at once', () => {
    expect(validateProject({ ...valid, name: '', description: 'd'.repeat(501) })).toEqual({
      name: 'required',
      description: 'descriptionTooLong',
    });
  });
});

describe('cleanProject', () => {
  it('trims the text and stores an empty description as null', () => {
    expect(cleanProject({ name: '  Revista facultății ', description: '   ', dueDate: null, color: 'peach' })).toEqual({
      name: 'Revista facultății',
      description: null,
      due_date: null,
      color: 'peach',
    });
  });

  it('keeps the description and the due date', () => {
    expect(cleanProject({ ...valid, description: ' Senzori ', dueDate: '2027-01-22' })).toEqual({
      name: 'Stație meteo IoT',
      description: 'Senzori',
      due_date: '2027-01-22',
      color: 'sky',
    });
  });
});

describe('normalizeInviteCode and validateInviteCode', () => {
  it('ignores case and spaces', () => {
    expect(normalizeInviteCode(' k7m 2qx ')).toBe('K7M2QX');
    expect(validateInviteCode(' k7m 2qx ')).toBeUndefined();
    expect(validateInviteCode('K7M2QX')).toBeUndefined();
  });

  it('requires a code', () => {
    expect(validateInviteCode('')).toBe('required');
    expect(validateInviteCode('   ')).toBe('required');
  });

  it('rejects codes that are not 6 letters and digits', () => {
    expect(validateInviteCode('K7M2Q')).toBe('invalidCode');
    expect(validateInviteCode('K7M2QXA')).toBe('invalidCode');
    expect(validateInviteCode('K7M-QX')).toBe('invalidCode');
    expect(validateInviteCode('K7M2QĂ')).toBe('invalidCode');
  });
});
