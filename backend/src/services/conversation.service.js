import Conversation from '../models/Conversation.js';
import CommunityMember from '../models/CommunityMember.js';
import User from '../models/User.js';
import ApiError from '../utils/ApiError.js';

const USER_FIELDS = 'username displayName avatar';
const OBJECT_ID = /^[a-f\d]{24}$/i;

function toConversationResponse(conversation, userId) {
  const other = conversation.participants.find((p) => String(p._id) !== String(userId));

  return {
    _id: conversation._id,
    lastMessageAt: conversation.lastMessageAt,
    user: other
      ? {
          userId: other._id,
          username: other.username,
          displayName: other.displayName,
          avatar: other.avatar,
        }
      : null,
  };
}

async function shareCommunity(userId, otherId) {
  const mine = await CommunityMember.distinct('community', { user: userId });

  if (mine.length === 0) return false;

  return Boolean(await CommunityMember.exists({ user: otherId, community: { $in: mine } }));
}

function findByPairKey(pairKey) {
  return Conversation.findOne({ pairKey }).populate('participants', USER_FIELDS);
}

export async function findOrCreateConversation(userId, otherId) {
  if (typeof otherId !== 'string' || !OBJECT_ID.test(otherId)) {
    throw new ApiError(404, 'User not found');
  }

  if (String(userId) === otherId) {
    throw new ApiError(400, 'You cannot message yourself');
  }

  const pairKey = [String(userId), otherId].sort().join(':');

  const existing = await findByPairKey(pairKey);
  if (existing) {
    return { conversation: toConversationResponse(existing, userId), created: false };
  }

  const [otherExists, allowed] = await Promise.all([
    User.exists({ _id: otherId }),
    shareCommunity(userId, otherId),
  ]);

  if (!otherExists || !allowed) {
    throw new ApiError(404, 'User not found');
  }

  try {
    await Conversation.create({ participants: [userId, otherId], pairKey });
  } catch (error) {
    // Both people started the conversation at the same moment: the other request won.
    if (error.code !== 11000) throw error;
    const winner = await findByPairKey(pairKey);
    return { conversation: toConversationResponse(winner, userId), created: false };
  }

  const created = await findByPairKey(pairKey);
  return { conversation: toConversationResponse(created, userId), created: true };
}

export async function getUserConversations(userId) {
  const conversations = await Conversation.find({ participants: userId })
    .sort({ lastMessageAt: -1 })
    .populate('participants', USER_FIELDS);

  return conversations.map((conversation) => toConversationResponse(conversation, userId));
}

// One payload per participant, since "user" is always the other person.
export async function getConversationUpdates(conversationId) {
  const conversation = await Conversation.findById(conversationId).populate(
    'participants',
    USER_FIELDS,
  );

  if (!conversation) return [];

  return conversation.participants.map((participant) => ({
    userId: String(participant._id),
    conversation: toConversationResponse(conversation, participant._id),
  }));
}