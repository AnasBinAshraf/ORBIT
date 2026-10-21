import { api } from './api'
import type { Project, ProjectChanges, ProjectInput, ProjectStatus } from '../types/project'

export async function getProjects(communityId: string, status: ProjectStatus): Promise<Project[]> {
  const { data } = await api.get<{ projects: Project[] }>(
    `/communities/${communityId}/projects`,
    { params: { status } },
  )
  return data.projects
}

export async function createProject(communityId: string, payload: ProjectInput): Promise<Project> {
  const { data } = await api.post<{ project: Project }>(
    `/communities/${communityId}/projects`,
    payload,
  )
  return data.project
}

export async function updateProject(
  communityId: string,
  projectId: string,
  changes: ProjectChanges,
): Promise<Project> {
  const { data } = await api.patch<{ project: Project }>(
    `/communities/${communityId}/projects/${projectId}`,
    changes,
  )
  return data.project
}