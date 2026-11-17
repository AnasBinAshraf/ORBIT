import ApiError from '../utils/ApiError.js';
import { canManageInScope } from '../utils/projectAccess.js';

export function useCommunityScope(req, res, next) {
  req.projectScope = { community: req.params.communityId, team: null };
  next();
}

export function useTeamScope(req, res, next) {
  req.projectScope = { community: req.team.community, team: req.team._id };
  next();
}

export function requireProjectPermission(permission) {
  return (req, res, next) => {
    if (!canManageInScope(req.projectScope, req.membership, req.teamMember, permission)) {
      throw new ApiError(403, 'You do not have permission to do that');
    }

    next();
  };
}