import type { CommunityRole } from '../types/community'
import type { TeamRole } from '../types/team'

export function canManageTeams(role: CommunityRole | undefined) {
  return role === 'owner' || role === 'admin'
}

export function canManageTeamMembers(role: CommunityRole | undefined, teamRole: TeamRole | null) {
  return canManageTeams(role) || teamRole === 'leader'
}

export function canEditTeam(role: CommunityRole | undefined, teamRole: TeamRole | null) {
  return canManageTeams(role) || teamRole === 'leader'
}

export function canManagePolls(role: CommunityRole | undefined, teamRole: TeamRole | null) {
  return (
    role === 'owner' ||
    role === 'admin' ||
    role === 'moderator' ||
    teamRole === 'leader' ||
    teamRole === 'moderator'
  )
}