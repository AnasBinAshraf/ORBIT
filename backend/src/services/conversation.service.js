import Conversation from '../models/Conversation.js';
import Message from '../models/Message.js';
import User from '../models/User.js';
import ApiError from '../utils/ApiError.js';
import { pairKeyFor } from '../utils/conversationStatus.js';

const USER_FIELDS = 'username displayName avatar';
const OBJECT_ID = /^[a-f\d]{24}$/i;

function toConversationResponse(conversation, userId, unreadCount = 0) {
  const other = conversation.participants.find((p) => String(p._id) !== String(userId));

  return {
    _id: conversation._id,
    lastMessageAt: conversation.lastMessageAt,
    unreadCount,
    status: conversation.status ?? 'active',
    requestedByMe: String(conversation.requestedBy) === String(userId),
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

// Messages from the other person that are newer than this user's read marker.
function countUnread(conversation, userId) {
  const marker = conversation.lastRead?.get(String(userId));
  const filter = { conversation: conversation._id, author: { $ne: userId } };

  if (marker) filter._id = { $gt: marker };

  return Message.countDocuments(filter);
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

  const pairKey = pairKeyFor(userId, otherId);

  const existing = await findByPairKey(pairKey);
  if (existing) {
    const unread = await countUnread(existing, userId);
    return { conversation: toConversationResponse(existing, userId, unread), created: false };
  }

    if (!(await User.exists({ _id: otherId }))) {
    throw new ApiError(404, 'User not found');
  }

  try {
    await Conversation.create({
      participants: [userId, otherId],
      pairKey,
      status: 'pending',
      requestedBy: userId,
    });
  } catch (error) {
    // Both people started the conversation at the same moment: the other request won.
    if (error.code !== 11000) throw error;
    const winner = await findByPairKey(pairKey);
    const unread = await countUnread(winner, userId);
    return { conversation: toConversationResponse(winner, userId, unread), created: false };
  }

  const created = await findByPairKey(pairKey);
  return { conversation: toConversationResponse(created, userId, 0), created: true };
}

export async function getUserConversations(userId) {
  const conversations = await Conversation.find({ participants: userId })
    .sort({ lastMessageAt: -1 })
    .populate('participants', USER_FIELDS);

  const counts = await Promise.all(conversations.map((c) => countUnread(c, userId)));

  return conversations.map((conversation, index) =>
    toConversationResponse(conversation, userId, counts[index]),
  );
}

export async function getConversationView(conversationId, userId) {
  const conversation = await Conversation.findById(conversationId).populate(
    'participants',
    USER_FIELDS,
  );

  if (!conversation) return null;

  return toConversationResponse(conversation, userId, await countUnread(conversation, userId));
}

// One payload per participant, since "user" is always the other person.
export async function getConversationUpdates(conversationId) {
  const conversation = await Conversation.findById(conversationId).populate(
    'participants',
    USER_FIELDS,
  );

  if (!conversation) return [];

  return Promise.all(
    conversation.participants.map(async (participant) => ({
      userId: String(participant._id),
      conversation: toConversationResponse(
        conversation,
        participant._id,
        await countUnread(conversation, participant._id),
      ),
    })),
  );
}

function assertResolved(changed) {
  if (!changed) {
    throw new ApiError(409, 'This message request is no longer pending');
  }
}

export async function acceptConversation(conversation, userId) {
  const result = await Conversation.updateOne(
    { _id: conversation._id, status: 'pending', requestedBy: { $ne: userId } },
    { $set: { status: 'active' } },
  );

  assertResolved(result.modifiedCount);
}

export async function declineConversation(conversation, userId) {
  const result = await Conversation.deleteOne({
    _id: conversation._id,
    status: 'pending',
    requestedBy: { $ne: userId },
  });

  assertResolved(result.deletedCount);
}

// Moves this user's read marker to the newest message in the conversation.
export async function markConversationRead(conversation, userId) {
  const latest = await Message.findOne({ conversation: conversation._id })
    .sort({ _id: -1 })
    .select('_id');

  if (!latest) return;

  await Conversation.updateOne(
    { _id: conversation._id },
    { $set: { [`lastRead.${userId}`]: latest._id } },
  );
}