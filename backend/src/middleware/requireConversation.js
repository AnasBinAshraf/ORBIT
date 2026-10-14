import mongoose from 'mongoose';
import Conversation from '../models/Conversation.js';
import ApiError from '../utils/ApiError.js';

export async function requireConversation(req, res, next) {
  const { conversationId } = req.params;

  if (!mongoose.isValidObjectId(conversationId)) {
    throw new ApiError(404, 'Conversation not found');
  }

  const conversation = await Conversation.findOne({
    _id: conversationId,
    participants: req.user.id,
  });

  if (!conversation) {
    throw new ApiError(404, 'Conversation not found');
  }

  req.conversation = conversation;
  next();
}