import ApiError from '../utils/ApiError.js';
import { hasPermission } from '../utils/permissions.js';

export function requirePermission(permission) {
  return (req, res, next) => {
    if (!hasPermission(req.membership.role, permission)) {
      throw new ApiError(403, 'You do not have permission to do that');
    }

    next();
  };
}