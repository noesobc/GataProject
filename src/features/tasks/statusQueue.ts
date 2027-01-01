import type { TaskStatus } from '@/features/tasks/status';

export type StatusQueueEvents = {
  // Writes the status of one task. Rejects when the server refuses it.
  send: (taskId: string, status: TaskStatus) => Promise<void>;
  // The server confirmed this status.
  onSaved: (taskId: string, status: TaskStatus) => void;
  // The server refused a change: the task must show `confirmed` again, the last status it accepted.
  onFailed: (taskId: string, confirmed: TaskStatus, error: unknown) => void;
  // No task has changes on the way any more.
  onIdle: () => void;
};

type Entry = { confirmed: TaskStatus; wanted: TaskStatus };

// Status changes of one project. Each tap only records the status the user wants now;
// one request per task is on the way at a time and, when it ends, the latest wanted status
// is sent if it is still different. So quick taps end with the last one, in that order,
// also in the database, and never with two writes racing each other.
export class TaskStatusQueue {
  private readonly entries = new Map<string, Entry>();

  constructor(private readonly events: StatusQueueEvents) {}

  // What the user wants for a task with changes on the way; undefined when none.
  wantedStatus(taskId: string): TaskStatus | undefined {
    return this.entries.get(taskId)?.wanted;
  }

  hasPending(): boolean {
    return this.entries.size > 0;
  }

  // `shown` is the status on the screen before the tap: the confirmed one if nothing is on the way.
  change(taskId: string, shown: TaskStatus, wanted: TaskStatus): void {
    const entry = this.entries.get(taskId);
    if (entry) {
      entry.wanted = wanted;
      return;
    }
    const created: Entry = { confirmed: shown, wanted };
    this.entries.set(taskId, created);
    void this.run(taskId, created);
  }

  // Forgets every change, as after signing out. Requests on the way end without effect.
  clear(): void {
    this.entries.clear();
  }

  private async run(taskId: string, entry: Entry): Promise<void> {
    while (entry.wanted !== entry.confirmed) {
      const target = entry.wanted;
      try {
        await this.events.send(taskId, target);
      } catch (error) {
        if (this.entries.get(taskId) !== entry) return;
        this.entries.delete(taskId);
        this.events.onFailed(taskId, entry.confirmed, error);
        this.afterTask();
        return;
      }
      if (this.entries.get(taskId) !== entry) return;
      entry.confirmed = target;
      this.events.onSaved(taskId, target);
    }
    this.entries.delete(taskId);
    this.afterTask();
  }

  private afterTask(): void {
    if (this.entries.size === 0) this.events.onIdle();
  }
}
