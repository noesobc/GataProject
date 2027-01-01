import { useSyncExternalStore } from 'react';

import type { TaskFilter } from '@/features/tasks/grouping';

export type TasksView = 'list' | 'board';

export type TaskViewPrefs = {
  view: TasksView;
  filter: TaskFilter;
  // Whether the Gata group of the list is open.
  doneOpen: boolean;
};

const initialPrefs: TaskViewPrefs = { view: 'list', filter: 'all', doneOpen: false };

// Kept while the app is open, the same for every project, and reset on sign-out.
let prefs = initialPrefs;
const listeners = new Set<() => void>();

function setPrefs(next: TaskViewPrefs) {
  prefs = next;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useTaskViewPrefs(): [TaskViewPrefs, (change: Partial<TaskViewPrefs>) => void] {
  const current = useSyncExternalStore(subscribe, () => prefs);
  return [current, (change) => setPrefs({ ...prefs, ...change })];
}

export function resetTaskViewPrefs(): void {
  setPrefs(initialPrefs);
}
