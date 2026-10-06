import ApiError from '../utils/ApiError.js';

export function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!allowedRoles.includes(req.membership.role)) {
      throw new ApiError(403, 'You do not have permission to do that');
    }

    next();
  };
}