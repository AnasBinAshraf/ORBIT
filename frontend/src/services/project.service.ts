import { api } from './api'
import { getProjectsPath } from '../utils/projectPaths'
import type {
  Project,
  ProjectChanges,
  ProjectInput,
  ProjectScope,
  ProjectStatus,
} from '../types/project'

export async function getProjects(scope: ProjectScope, status: ProjectStatus): Promise<Project[]> {
  const { data } = await api.get<{ projects: Project[] }>(getProjectsPath(scope), {
    params: { status },
  })
  return data.projects
}

export async function createProject(scope: ProjectScope, payload: ProjectInput): Promise<Project> {
  const { data } = await api.post<{ project: Project }>(getProjectsPath(scope), payload)
  return data.project
}

export async function updateProject(
  scope: ProjectScope,
  projectId: string,
  changes: ProjectChanges,
): Promise<Project> {
  const { data } = await api.patch<{ project: Project }>(
    `${getProjectsPath(scope)}/${projectId}`,
    changes,
  )
  return data.project
}