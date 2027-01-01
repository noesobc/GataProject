import { boardColumns, filterTasks, listGroups, sortTasks } from './grouping';
import { nextStatus, type TaskStatus } from './status';

type Item = { id: string; status: TaskStatus; dueDate: string | null; createdAt: string; assigneeId: string | null };

function task(id: string, fields: Partial<Item> = {}): Item {
  return { id, status: 'todo', dueDate: null, createdAt: '2027-01-01T10:00:00Z', assigneeId: null, ...fields };
}

const ids = (items: readonly Item[]) => items.map((item) => item.id);

describe('nextStatus', () => {
  it('goes from todo to doing to done and back to todo', () => {
    expect(nextStatus('todo')).toBe('doing');
    expect(nextStatus('doing')).toBe('done');
    expect(nextStatus('done')).toBe('todo');
  });
});

describe('sortTasks', () => {
  it('puts sooner due dates first and tasks without a date last', () => {
    const tasks = [task('none'), task('later', { dueDate: '2027-02-01' }), task('sooner', { dueDate: '2027-01-09' })];
    expect(ids(sortTasks(tasks))).toEqual(['sooner', 'later', 'none']);
  });

  it('keeps the oldest first when the due date is the same', () => {
    const tasks = [
      task('newer', { dueDate: '2027-01-09', createdAt: '2027-01-02T08:00:00Z' }),
      task('older', { dueDate: '2027-01-09', createdAt: '2027-01-01T08:00:00Z' }),
      task('undated new', { createdAt: '2027-01-03T08:00:00Z' }),
      task('undated old', { createdAt: '2027-01-01T09:00:00Z' }),
    ];
    expect(ids(sortTasks(tasks))).toEqual(['older', 'newer', 'undated old', 'undated new']);
  });

  it('does not change the list it receives', () => {
    const tasks = [task('none'), task('dated', { dueDate: '2027-01-09' })];
    sortTasks(tasks);
    expect(ids(tasks)).toEqual(['none', 'dated']);
  });
});

describe('filterTasks', () => {
  const tasks = [task('mine', { assigneeId: 'me' }), task('theirs', { assigneeId: 'them' }), task('nobody')];

  it('keeps every task with "Toate"', () => {
    expect(ids(filterTasks(tasks, 'all', 'me'))).toEqual(['mine', 'theirs', 'nobody']);
  });

  it('keeps only the tasks assigned to the user with "Ale mele"', () => {
    expect(ids(filterTasks(tasks, 'mine', 'me'))).toEqual(['mine']);
    expect(filterTasks(tasks, 'mine', 'someone else')).toEqual([]);
  });
});

describe('listGroups', () => {
  it('orders the groups În lucru, De făcut and Gata and leaves out empty ones', () => {
    const groups = listGroups([task('a', { status: 'done' }), task('b'), task('c', { status: 'done' })]);
    expect(groups.map((group) => group.status)).toEqual(['todo', 'done']);
    expect(groups.map((group) => ids(group.tasks))).toEqual([['b'], ['a', 'c']]);

    const all = listGroups([task('a', { status: 'done' }), task('b'), task('c', { status: 'doing' })]);
    expect(all.map((group) => group.status)).toEqual(['doing', 'todo', 'done']);
  });

  it('keeps the date order inside each group', () => {
    const groups = listGroups([
      task('undated', { status: 'doing' }),
      task('soon', { status: 'doing', dueDate: '2027-01-02' }),
      task('todo'),
    ]);
    expect(ids(groups[0].tasks)).toEqual(['soon', 'undated']);
  });

  it('returns no groups without tasks', () => {
    expect(listGroups([])).toEqual([]);
  });
});

describe('boardColumns', () => {
  it('always has De făcut, În lucru and Gata, even when empty', () => {
    const columns = boardColumns([task('a', { status: 'doing' })]);
    expect(columns.map((column) => column.status)).toEqual(['todo', 'doing', 'done']);
    expect(columns.map((column) => ids(column.tasks))).toEqual([[], ['a'], []]);
  });

  it('keeps the date order inside each column', () => {
    const columns = boardColumns([task('undated'), task('dated', { dueDate: '2027-01-05' })]);
    expect(ids(columns[0].tasks)).toEqual(['dated', 'undated']);
  });
});
