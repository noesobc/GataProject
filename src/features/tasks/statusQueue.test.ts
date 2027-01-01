import { nextStatus, type TaskStatus } from './status';
import { TaskStatusQueue } from './statusQueue';

type Call = { taskId: string; status: TaskStatus; resolve: () => void; reject: (error: unknown) => void };

// A fake server whose answers the test releases one by one.
function setup() {
  const calls: Call[] = [];
  const saved: [string, TaskStatus][] = [];
  const failed: [string, TaskStatus][] = [];
  let idle = 0;
  const queue = new TaskStatusQueue({
    send: (taskId, status) =>
      new Promise<void>((resolve, reject) => {
        calls.push({ taskId, status, resolve, reject });
      }),
    onSaved: (taskId, status) => saved.push([taskId, status]),
    onFailed: (taskId, confirmed) => failed.push([taskId, confirmed]),
    onIdle: () => {
      idle += 1;
    },
  });
  return { queue, calls, saved, failed, idleCount: () => idle };
}

// Lets the queue continue after a fake answer.
const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

// Taps the mark like the screen does: from the status on the screen to the next one.
function tap(queue: TaskStatusQueue, taskId: string, shown: TaskStatus): TaskStatus {
  const wanted = nextStatus(queue.wantedStatus(taskId) ?? shown);
  queue.change(taskId, queue.wantedStatus(taskId) ?? shown, wanted);
  return wanted;
}

describe('TaskStatusQueue', () => {
  it('saves the last status after quick taps, one request at a time', async () => {
    const { queue, calls, saved, failed, idleCount } = setup();

    expect(tap(queue, 't1', 'todo')).toBe('doing');
    expect(tap(queue, 't1', 'todo')).toBe('done');
    expect(tap(queue, 't1', 'todo')).toBe('todo');
    expect(tap(queue, 't1', 'todo')).toBe('doing');
    expect(calls.map((call) => call.status)).toEqual(['doing']);

    calls[0].resolve();
    await settle();
    // Only the last wanted status is sent after the first answer.
    expect(calls.map((call) => call.status)).toEqual(['doing']);
    expect(queue.hasPending()).toBe(false);
    expect(saved).toEqual([['t1', 'doing']]);
    expect(failed).toEqual([]);
    expect(idleCount()).toBe(1);
  });

  it('sends the status wanted at the end when it differs from the one just saved', async () => {
    const { queue, calls, saved } = setup();

    tap(queue, 't1', 'todo');
    tap(queue, 't1', 'todo');
    calls[0].resolve();
    await settle();
    expect(calls.map((call) => call.status)).toEqual(['doing', 'done']);
    expect(queue.wantedStatus('t1')).toBe('done');

    calls[1].resolve();
    await settle();
    expect(saved).toEqual([
      ['t1', 'doing'],
      ['t1', 'done'],
    ]);
    expect(queue.hasPending()).toBe(false);
  });

  it('goes back to the last confirmed status when a change fails', async () => {
    const { queue, calls, failed, idleCount } = setup();

    tap(queue, 't1', 'todo');
    tap(queue, 't1', 'todo');
    calls[0].resolve();
    await settle();
    calls[1].reject(new Error('offline'));
    await settle();

    expect(failed).toEqual([['t1', 'doing']]);
    expect(queue.wantedStatus('t1')).toBeUndefined();
    expect(idleCount()).toBe(1);
  });

  it('goes back to the status before the taps when the first change fails', async () => {
    const { queue, calls, failed } = setup();

    tap(queue, 't1', 'done');
    tap(queue, 't1', 'done');
    calls[0].reject(new Error('offline'));
    await settle();

    expect(failed).toEqual([['t1', 'done']]);
    expect(calls).toHaveLength(1);
  });

  it('is idle only when no task of the project has changes on the way', async () => {
    const { queue, calls, idleCount } = setup();

    tap(queue, 't1', 'todo');
    tap(queue, 't2', 'doing');
    calls[0].resolve();
    await settle();
    expect(idleCount()).toBe(0);
    expect(queue.hasPending()).toBe(true);

    calls[1].resolve();
    await settle();
    expect(idleCount()).toBe(1);
  });

  it('ignores answers that arrive after clearing', async () => {
    const { queue, calls, saved, idleCount } = setup();

    tap(queue, 't1', 'todo');
    queue.clear();
    calls[0].resolve();
    await settle();

    expect(saved).toEqual([]);
    expect(idleCount()).toBe(0);
  });
});
