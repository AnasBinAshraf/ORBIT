import { hasPermission } from './permissions.js';
import { canActInTeam } from './teamPermissions.js';

export function canManageInScope(scope, membership, teamMember, permission) {
  if (scope.team) {
    return canActInTeam(membership.role, teamMember?.role, permission);
  }

  return hasPermission(membership.role, permission);
}