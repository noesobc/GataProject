import type { SupabaseClient } from '@supabase/supabase-js';

import { toTaskStatus, type TaskStatus } from '@/features/tasks/status';
import type { Database } from '@/lib/database.types';

// The reads of the task screens. They take the client as an argument, so the remote
// permission tests run exactly these queries with their own signed-in users.

type Client = SupabaseClient<Database>;

export type TaskListItem = {
  id: string;
  title: string;
  status: TaskStatus;
  dueDate: string | null;
  // Who the task is assigned to; never the creator (created_by).
  assigneeId: string | null;
  createdAt: string;
  subtasksDone: number;
  subtasksTotal: number;
};

export type Subtask = {
  id: string;
  title: string;
  done: boolean;
  // Shown before the server confirms it; it cannot be checked or deleted yet.
  pending?: boolean;
};

export type Task = {
  id: string;
  title: string;
  status: TaskStatus;
  assigneeId: string | null;
  dueDate: string | null;
  description: string | null;
  subtasks: Subtask[];
};

// Sooner due dates first, tasks without a date last, then the oldest first.
export async function fetchTasks(client: Client, projectId: string): Promise<TaskListItem[]> {
  const { data, error } = await client
    .from('tasks')
    .select('id, title, status, due_date, assignee_id, created_at, subtasks(done)')
    .eq('project_id', projectId)
    .order('due_date', { ascending: true, nullsFirst: false })
    .order('created_at', { ascending: true });
  if (error) throw error;
  return data.map((row) => ({
    id: row.id,
    title: row.title,
    status: toTaskStatus(row.status),
    dueDate: row.due_date,
    assigneeId: row.assignee_id,
    createdAt: row.created_at,
    subtasksDone: row.subtasks.filter((subtask) => subtask.done).length,
    subtasksTotal: row.subtasks.length,
  }));
}

// Null when the task does not exist or the user is not a member: RLS hides both the same way.
export async function fetchTask(client: Client, projectId: string, taskId: string): Promise<Task | null> {
  const { data, error } = await client
    .from('tasks')
    .select('id, title, status, assignee_id, due_date, description, subtasks(id, title, done)')
    .eq('id', taskId)
    .eq('project_id', projectId)
    .order('created_at', { referencedTable: 'subtasks', ascending: true })
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;
  return {
    id: data.id,
    title: data.title,
    status: toTaskStatus(data.status),
    assigneeId: data.assignee_id,
    dueDate: data.due_date,
    description: data.description,
    subtasks: data.subtasks,
  };
}
