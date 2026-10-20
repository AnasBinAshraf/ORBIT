import Block from '../models/Block.js';
import Conversation from '../models/Conversation.js';
import User from '../models/User.js';
import ApiError from '../utils/ApiError.js';
import { pairKeyFor } from '../utils/conversationStatus.js';

const OBJECT_ID = /^[a-f\d]{24}$/i;
const USER_FIELDS = 'username displayName avatar';
const MAX_LISTED = 200;

function parseTarget(targetId) {
  if (typeof targetId !== 'string' || !OBJECT_ID.test(targetId)) {
    throw new ApiError(404, 'User not found');
  }

  return targetId.toLowerCase();
}

async function conversationWith(userId, targetId) {
  const conversation = await Conversation.findOne({
    pairKey: pairKeyFor(userId, targetId),
  }).select('_id');

  return conversation?._id ?? null;
}

export async function blockUser(userId, rawTargetId) {
  const targetId = parseTarget(rawTargetId);

  if (String(userId) === targetId) {
    throw new ApiError(400, 'You cannot block yourself');
  }

  if (!(await User.exists({ _id: targetId }))) {
    throw new ApiError(404, 'User not found');
  }

  try {
    await Block.create({ blocker: userId, blocked: targetId });
  } catch (error) {
    if (error.code !== 11000) throw error;
  }

  return conversationWith(userId, targetId);
}

export async function unblockUser(userId, rawTargetId) {
  const targetId = parseTarget(rawTargetId);

  await Block.deleteOne({ blocker: userId, blocked: targetId });

  return conversationWith(userId, targetId);
}

export async function listBlockedUsers(userId) {
  const blocks = await Block.find({ blocker: userId })
    .sort({ _id: -1 })
    .limit(MAX_LISTED)
    .populate('blocked', USER_FIELDS)
    .lean();

  return blocks
    .filter((block) => block.blocked)
    .map((block) => ({
      userId: block.blocked._id,
      username: block.blocked.username,
      displayName: block.blocked.displayName,
      avatar: block.blocked.avatar,
      blockedAt: block.createdAt,
    }));
}