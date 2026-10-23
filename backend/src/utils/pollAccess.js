import { hasPermission } from './permissions.js';
import { hasTeamPermission } from './teamPermissions.js';

export function canManagePolls(communityRole, teamRole = null) {
  return hasPermission(communityRole, 'poll:manage') || hasTeamPermission(teamRole, 'team:moderate');
}