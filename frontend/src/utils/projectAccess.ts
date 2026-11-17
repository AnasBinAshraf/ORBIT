import type { CommunityRole } from '../types/community'
import type { TeamRole } from '../types/team'

export function canManageProjects(role: CommunityRole) {
  return role === 'owner' || role === 'admin'
}

export function canManageTasks(role: CommunityRole) {
  return role !== 'member'
}

export function getProjectAccess(
  role: CommunityRole,
  teamId: string | undefined,
  teamRole: TeamRole | null,
) {
  if (!teamId) {
    return { canManageProjects: canManageProjects(role), canManageTasks: canManageTasks(role) }
  }

  const isStaff = canManageProjects(role)

  return {
    canManageProjects: isStaff || teamRole === 'leader',
    canManageTasks: isStaff || teamRole === 'leader' || teamRole === 'moderator',
  }
}

export type ProjectAccess = ReturnType<typeof getProjectAccess>