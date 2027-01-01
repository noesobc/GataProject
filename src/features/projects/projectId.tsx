import { createContext, use, type ReactNode } from 'react';

// The id of the open project, read once by the layout of /project/[id].
// A tab opened from the bottom bar does not receive the [id] segment in its own
// route params, so screens inside a project read the id from here instead.
const ProjectIdContext = createContext<string | null>(null);

export function ProjectIdProvider({ projectId, children }: { projectId: string; children: ReactNode }) {
  return <ProjectIdContext value={projectId}>{children}</ProjectIdContext>;
}

export function useProjectId(): string {
  const projectId = use(ProjectIdContext);
  if (!projectId) throw new Error('useProjectId must be used inside the /project/[id] layout');
  return projectId;
}
