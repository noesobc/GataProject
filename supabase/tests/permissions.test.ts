/// <reference types="jest" />
// Runs against the hosted Supabase project with two real users (CNF3).
// User A owns a project; user B starts as an outsider, then joins with the invite
// code and leaves again. Run with `npm run test:permissions`.
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

import { fetchTask, fetchTasks } from '../../src/features/tasks/queries';
import type { Database } from '../../src/lib/database.types';

type Client = SupabaseClient<Database>;
type TableName = keyof Database['public']['Tables'];

const PERMISSION_DENIED = '42501';
const FOREIGN_KEY_VIOLATION = '23503';
// Raised by join_project for a code that matches no project.
const NO_DATA_FOUND = 'P0002';

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing ${name} in .env`);
  return value;
}

const url = requireEnv('EXPO_PUBLIC_SUPABASE_URL');
const publishableKey = requireEnv('EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY');

function newClient(): Client {
  return createClient<Database>(url, publishableKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

async function signIn(prefix: 'A' | 'B'): Promise<{ client: Client; userId: string }> {
  const client = newClient();
  const { data, error } = await client.auth.signInWithPassword({
    email: requireEnv(`PERMISSIONS_TEST_USER_${prefix}_EMAIL`),
    password: requireEnv(`PERMISSIONS_TEST_USER_${prefix}_PASSWORD`),
  });
  if (error) throw error;
  return { client, userId: data.user.id };
}

const tables: readonly TableName[] = [
  'profiles',
  'projects',
  'project_members',
  'tasks',
  'subtasks',
  'messages',
  'activity_events',
  'ai_summaries',
];

// activity_events and ai_summaries stay empty until T14 and T15 write them.
const rowsExpectedForOwner: Record<TableName, number> = {
  profiles: 1,
  projects: 1,
  project_members: 1,
  tasks: 1,
  subtasks: 1,
  messages: 1,
  activity_events: 0,
  ai_summaries: 0,
};

let a: Client;
let b: Client;
let aId: string;
let bId: string;
let projectId: string;
let taskId: string;

// The rows of each table that belong to A or to A's project.
function selectOwnedRows(client: Client, table: TableName) {
  switch (table) {
    case 'profiles':
      return client.from('profiles').select('*').eq('id', aId);
    case 'projects':
      return client.from('projects').select('*').eq('id', projectId);
    case 'project_members':
      return client.from('project_members').select('*').eq('project_id', projectId);
    case 'tasks':
      return client.from('tasks').select('*').eq('project_id', projectId);
    case 'subtasks':
      return client.from('subtasks').select('*').eq('task_id', taskId);
    case 'messages':
      return client.from('messages').select('*').eq('project_id', projectId);
    case 'activity_events':
      return client.from('activity_events').select('*').eq('project_id', projectId);
    case 'ai_summaries':
      return client.from('ai_summaries').select('*').eq('project_id', projectId);
  }
}

beforeAll(async () => {
  ({ client: a, userId: aId } = await signIn('A'));
  ({ client: b, userId: bId } = await signIn('B'));

  const project = await a.from('projects').insert({ name: 'Permissions test', color: 'sky' }).select().single();
  if (project.error) throw project.error;
  projectId = project.data.id;

  const task = await a.from('tasks').insert({ project_id: projectId, title: 'Permissions task' }).select().single();
  if (task.error) throw task.error;
  taskId = task.data.id;

  const subtask = await a.from('subtasks').insert({ task_id: taskId, title: 'Permissions subtask' });
  if (subtask.error) throw subtask.error;

  const message = await a.from('messages').insert({ project_id: projectId, body: 'Permissions message' });
  if (message.error) throw message.error;
});

afterAll(async () => {
  if (projectId) {
    const { error } = await a.from('projects').delete().eq('id', projectId);
    if (error) throw error;
  }
});

describe('project owner', () => {
  it.each(tables)('reads its own rows in %s', async (table) => {
    const { data, error } = await selectOwnedRows(a, table);
    expect(error).toBeNull();
    expect(data).toHaveLength(rowsExpectedForOwner[table]);
  });

  it('is added as a member of the new project', async () => {
    const { data, error } = await a.from('project_members').select('user_id').eq('project_id', projectId);
    expect(error).toBeNull();
    expect(data).toEqual([{ user_id: aId }]);
  });

  it('cannot change owner_id or invite_code', async () => {
    const owner = await a.from('projects').update({ owner_id: bId }).eq('id', projectId);
    expect(owner.error?.code).toBe(PERMISSION_DENIED);

    const code = await a.from('projects').update({ invite_code: 'AAAAAA' }).eq('id', projectId);
    expect(code.error?.code).toBe(PERMISSION_DENIED);
  });

  it('cannot leave its own project', async () => {
    const { data, error } = await a
      .from('project_members')
      .delete()
      .eq('project_id', projectId)
      .eq('user_id', aId)
      .select();
    expect(error).toBeNull();
    expect(data).toEqual([]);
  });

  it('cannot assign a task to someone who is not a member', async () => {
    const { error } = await a.from('tasks').update({ assignee_id: bId }).eq('id', taskId);
    expect(error?.code).toBe(FOREIGN_KEY_VIOLATION);
  });

  it('cannot send a message in the name of someone else', async () => {
    const { error } = await a.from('messages').insert({ project_id: projectId, body: 'Spoofed', author_id: bId });
    expect(error?.code).toBe(PERMISSION_DENIED);
  });

  it('cannot write activity events or summaries', async () => {
    const event = await a.from('activity_events').insert({ project_id: projectId, kind: 'task_created' });
    expect(event.error?.code).toBe(PERMISSION_DENIED);

    const summary = await a.from('ai_summaries').insert({ project_id: projectId, content: 'Fake summary' });
    expect(summary.error?.code).toBe(PERMISSION_DENIED);
  });
});

describe('outsider', () => {
  it.each(tables)('reads 0 rows of the project in %s', async (table) => {
    const { data, error } = await selectOwnedRows(b, table);
    expect(error).toBeNull();
    expect(data).toEqual([]);
  });

  it('cannot add rows to the project', async () => {
    const inserts = await Promise.all([
      b.from('tasks').insert({ project_id: projectId, title: 'Intruder task' }),
      b.from('subtasks').insert({ task_id: taskId, title: 'Intruder subtask' }),
      b.from('messages').insert({ project_id: projectId, body: 'Intruder message' }),
      b.from('project_members').insert({ project_id: projectId, user_id: bId }),
      b.from('activity_events').insert({ project_id: projectId, kind: 'member_joined' }),
      b.from('ai_summaries').insert({ project_id: projectId, content: 'Intruder summary' }),
    ]);
    for (const { error } of inserts) {
      expect(error?.code).toBe(PERMISSION_DENIED);
    }
  });

  it('cannot change or delete the project, its task or the owner profile', async () => {
    const changes = await Promise.all([
      b.from('projects').update({ name: 'Hacked' }).eq('id', projectId).select(),
      b.from('projects').delete().eq('id', projectId).select(),
      b.from('tasks').update({ title: 'Hacked' }).eq('id', taskId).select(),
      b.from('tasks').delete().eq('id', taskId).select(),
      b.from('profiles').update({ name: 'Hacked' }).eq('id', aId).select(),
    ]);
    for (const { data, error } of changes) {
      expect(error).toBeNull();
      expect(data).toEqual([]);
    }

    const project = await a.from('projects').select('name').eq('id', projectId).single();
    expect(project.data?.name).toBe('Permissions test');
    const task = await a.from('tasks').select('title').eq('id', taskId).single();
    expect(task.data?.title).toBe('Permissions task');
    const profile = await a.from('profiles').select('name').eq('id', aId).single();
    expect(profile.data?.name).not.toBe('Hacked');
  });
});

// Runs after 'outsider': B joins with the code, acts as a member and leaves again.
// The tests depend on each other and run in order.
describe('member who joined with the code', () => {
  let inviteCode: string;

  beforeAll(async () => {
    const { data, error } = await a.from('projects').select('invite_code').eq('id', projectId).single();
    if (error) throw error;
    inviteCode = data.invite_code;
  });

  it('cannot see the project before joining', async () => {
    const { data, error } = await b.from('projects').select('id').eq('id', projectId);
    expect(error).toBeNull();
    expect(data).toEqual([]);
  });

  it('joins with the code, ignoring case and spaces', async () => {
    const typed = ` ${inviteCode.slice(0, 3).toLowerCase()} ${inviteCode.slice(3)} `;
    const { data, error } = await b.rpc('join_project', { code: typed });
    expect(error).toBeNull();
    expect(data).toBe(projectId);
  });

  it('sees the project and its members', async () => {
    const project = await b.from('projects').select('id').eq('id', projectId);
    expect(project.error).toBeNull();
    expect(project.data).toHaveLength(1);

    const members = await b.from('project_members').select('user_id').eq('project_id', projectId);
    expect(members.data?.map((m) => m.user_id).sort()).toEqual([aId, bId].sort());
  });

  it('can edit the project', async () => {
    const { data, error } = await b
      .from('projects')
      .update({ name: 'Edited by member' })
      .eq('id', projectId)
      .select('name');
    expect(error).toBeNull();
    expect(data).toEqual([{ name: 'Edited by member' }]);
  });

  it('cannot delete the project', async () => {
    const { data, error } = await b.from('projects').delete().eq('id', projectId).select();
    expect(error).toBeNull();
    expect(data).toEqual([]);

    const project = await a.from('projects').select('id').eq('id', projectId);
    expect(project.data).toHaveLength(1);
  });

  it('does not become a member twice when using the code again', async () => {
    const { data, error } = await b.rpc('join_project', { code: inviteCode });
    expect(error).toBeNull();
    expect(data).toBe(projectId);

    const members = await a.from('project_members').select('user_id').eq('project_id', projectId);
    expect(members.data).toHaveLength(2);
  });

  it('fails with a code that does not exist', async () => {
    // The code alphabet has no 0, so this code can never be generated.
    const { data, error } = await b.rpc('join_project', { code: '000000' });
    expect(data).toBeNull();
    expect(error?.code).toBe(NO_DATA_FOUND);
  });

  it('stops seeing the project after leaving', async () => {
    const left = await b
      .from('project_members')
      .delete()
      .eq('project_id', projectId)
      .eq('user_id', bId)
      .select('user_id');
    expect(left.error).toBeNull();
    expect(left.data).toEqual([{ user_id: bId }]);

    const project = await b.from('projects').select('id').eq('id', projectId);
    expect(project.error).toBeNull();
    expect(project.data).toEqual([]);

    const members = await a.from('project_members').select('user_id').eq('project_id', projectId);
    expect(members.data).toEqual([{ user_id: aId }]);
  });
});

describe('anonymous client', () => {
  it.each(tables)('has no access to %s', async (table) => {
    const { error } = await newClient().from(table).select('*').limit(1);
    expect(error?.code).toBe(PERMISSION_DENIED);
  });

  it('cannot join a project', async () => {
    const { error } = await newClient().rpc('join_project', { code: 'ABCDEF' });
    expect(error?.code).toBe(PERMISSION_DENIED);
  });
});

// The same functions the task screens call, so a broken select fails here first.
describe('task queries of the app', () => {
  let listProjectId: string;

  beforeAll(async () => {
    const project = await a.from('projects').insert({ name: 'Task queries test', color: 'mint' }).select('id, invite_code').single();
    if (project.error) throw project.error;
    listProjectId = project.data.id;

    const joined = await b.rpc('join_project', { code: project.data.invite_code });
    if (joined.error) throw joined.error;
  });

  afterAll(async () => {
    if (!listProjectId) return;
    const { error } = await a.from('projects').delete().eq('id', listProjectId);
    if (error) throw error;
  });

  async function addTask(title: string, fields: { due_date?: string; assignee_id?: string } = {}): Promise<string> {
    const { data, error } = await a
      .from('tasks')
      .insert({ project_id: listProjectId, title, ...fields })
      .select('id')
      .single();
    if (error) throw error;
    return data.id;
  }

  it('lists no tasks in a new project', async () => {
    await expect(fetchTasks(a, listProjectId)).resolves.toEqual([]);
  });

  it('lists tasks with and without an assignee, sooner due dates first and undated last', async () => {
    await addTask('Without date', { assignee_id: bId });
    await addTask('Later', { due_date: '2027-02-01' });
    await addTask('Sooner', { due_date: '2027-01-20', assignee_id: bId });

    const tasks = await fetchTasks(a, listProjectId);
    expect(tasks.map((task) => task.title)).toEqual(['Sooner', 'Later', 'Without date']);
    // A created every task, so the assignee cannot come from created_by.
    expect(tasks.map((task) => task.assigneeId)).toEqual([bId, null, bId]);
    expect(tasks[0]).toMatchObject({ status: 'todo', dueDate: '2027-01-20', subtasksDone: 0, subtasksTotal: 0 });

    await expect(fetchTasks(b, listProjectId)).resolves.toEqual(tasks);
  });

  it('reads a task with its subtasks in the order they were added', async () => {
    const taskWithSubtasks = await addTask('With subtasks', { assignee_id: aId });
    for (const subtask of [
      { title: 'First', done: true },
      { title: 'Second', done: false },
    ]) {
      const { error } = await a.from('subtasks').insert({ task_id: taskWithSubtasks, ...subtask });
      if (error) throw error;
    }

    const task = await fetchTask(b, listProjectId, taskWithSubtasks);
    expect(task).toMatchObject({ title: 'With subtasks', status: 'todo', assigneeId: aId, dueDate: null, description: null });
    expect(task?.subtasks.map(({ title, done }) => ({ title, done }))).toEqual([
      { title: 'First', done: true },
      { title: 'Second', done: false },
    ]);

    const listed = (await fetchTasks(a, listProjectId)).find((item) => item.id === taskWithSubtasks);
    expect(listed).toMatchObject({ subtasksDone: 1, subtasksTotal: 2 });
  });

  it('returns null for a task that does not exist or belongs to another project', async () => {
    await expect(fetchTask(a, listProjectId, '00000000-0000-4000-8000-000000000000')).resolves.toBeNull();
    await expect(fetchTask(a, listProjectId, taskId)).resolves.toBeNull();
  });
});
