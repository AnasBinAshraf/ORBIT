import ApiError from '../utils/ApiError.js';
import { canManagePolls } from '../utils/pollAccess.js';

export function requirePollManager(req, res, next) {
  if (!canManagePolls(req.membership.role, req.teamRole)) {
    throw new ApiError(403, 'You do not have permission to manage polls');
  }

  next();
}