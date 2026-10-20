import ApiError from '../utils/ApiError.js';
import { hasBlocked, otherParticipant } from '../utils/blocks.js';

export async function requireUnblocked(req, res, next) {
  const other = otherParticipant(req.conversation, req.user.id);

  if (other && (await hasBlocked(req.user.id, other))) {
    throw new ApiError(403, 'Unblock this user to send messages');
  }

  next();
}