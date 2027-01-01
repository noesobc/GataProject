import { projectKey } from '@/features/projects/useProjects';

// Under projectKey, so leaving or deleting the project clears them too.
export const tasksKey = (projectId: string) => [...projectKey(projectId), 'tasks'] as const;
export const taskKey = (projectId: string, taskId: string) => [...projectKey(projectId), 'task', taskId] as const;
// Every task detail of the project.
export const taskDetailsKey = (projectId: string) => [...projectKey(projectId), 'task'] as const;
