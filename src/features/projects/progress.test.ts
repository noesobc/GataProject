import { countTasks, progressLabel } from './progress';

describe('countTasks', () => {
  it('counts each state', () => {
    const tasks = [{ status: 'done' }, { status: 'doing' }, { status: 'done' }, { status: 'todo' }];
    expect(countTasks(tasks)).toEqual({ todo: 1, doing: 1, done: 2 });
  });

  it('returns zeros for a project without tasks', () => {
    expect(countTasks([])).toEqual({ todo: 0, doing: 0, done: 0 });
  });
});

describe('progressLabel', () => {
  it('uses the plural of the total', () => {
    expect(progressLabel({ todo: 3, doing: 2, done: 7 })).toBe('7 din 12 sarcini gata');
    expect(progressLabel({ todo: 10, doing: 3, done: 7 })).toBe('7 din 20 de sarcini gata');
    expect(progressLabel({ todo: 1, doing: 0, done: 0 })).toBe('0 din 1 sarcină gata');
  });

  it('says there are no tasks yet', () => {
    expect(progressLabel({ todo: 0, doing: 0, done: 0 })).toBe('Nicio sarcină încă');
  });
});
