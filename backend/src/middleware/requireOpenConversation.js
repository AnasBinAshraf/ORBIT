import ApiError from '../utils/ApiError.js';
import { isOpen } from '../utils/conversationStatus.js';

export function requireOpenConversation(req, res, next) {
  if (!isOpen(req.conversation)) {
    throw new ApiError(403, 'This message request has not been accepted yet');
  }

  next();
}