import { hasPermission } from './permissions.js';

const TEAM_PERMISSIONS = {
  'team:manage-members': ['leader'],
  'team:edit': ['leader'],
  'team:moderate': ['leader', 'moderator'],
  'project:manage': ['leader'],
  'task:manage': ['leader', 'moderator'],
};

export function hasTeamPermission(teamRole, permission) {
  return TEAM_PERMISSIONS[permission]?.includes(teamRole) ?? false;
}

export function canActInTeam(communityRole, teamRole, permission) {
  if (hasPermission(communityRole, 'team:manage')) return true;

  return hasTeamPermission(teamRole, permission);
}