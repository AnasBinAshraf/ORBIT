import type { ProjectScope } from '../types/project'

export function getProjectsPath({ communityId, teamId }: ProjectScope) {
  const base = `/communities/${communityId}`

  return teamId ? `${base}/teams/${teamId}/projects` : `${base}/projects`
}