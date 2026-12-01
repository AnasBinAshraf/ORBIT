import ApiError from '../utils/ApiError.js';
import { hasPermission } from '../utils/permissions.js';

export function requireCanPost(req, res, next) {
  const restricted = req.channel.announcementOnly;

  if (restricted && !hasPermission(req.membership.role, 'message:post-announcement')) {
    throw new ApiError(403, 'Only admins can post in this channel');
  }

  next();
}