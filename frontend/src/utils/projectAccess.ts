import type { CommunityRole } from '../types/community'

export function canManageProjects(role: CommunityRole) {
  return role === 'owner' || role === 'admin'
}

export function canManageTasks(role: CommunityRole) {
  return role !== 'member'
}