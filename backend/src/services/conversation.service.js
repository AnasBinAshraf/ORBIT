import Conversation from '../models/Conversation.js';
import Message from '../models/Message.js';
import User from '../models/User.js';
import ApiError from '../utils/ApiError.js';
import { pairKeyFor } from '../utils/conversationStatus.js';
import { blockedIdsBy, hasBlocked, otherParticipant } from '../utils/blocks.js';
import { receiptFor, receiptsEnabled } from '../utils/receipts.js';

const USER_FIELDS = 'username displayName avatar readReceipts';
const OBJECT_ID = /^[a-f\d]{24}$/i;

function toConversationResponse(conversation, userId, unreadCount = 0, blockedIds = new Set()) {
  const other = conversation.participants.find((p) => String(p._id) !== String(userId));

  return {
    _id: conversation._id,
    lastMessageAt: conversation.lastMessageAt,
    unreadCount,
    status: conversation.status ?? 'active',
    requestedByMe: String(conversation.requestedBy) === String(userId),
    blockedByMe: other ? blockedIds.has(String(other._id)) : false,
    otherReceipt: receiptFor(conversation, userId, other, blockedIds),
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
  const filter = {
    conversation: conversation._id,
    author: { $ne: userId },
    deletedAt: null,
    hiddenBy: { $ne: userId },
    hiddenFrom: { $ne: userId },
  };

  if (marker) filter._id = { $gt: marker };

  return Message.countDocuments(filter);
}

function isHiddenRequest(conversation, userId, blockedIds) {
  return (
    conversation.status === 'pending' &&
    String(conversation.requestedBy) !== String(userId) &&
    blockedIds.has(String(conversation.requestedBy))
  );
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
  const blockedIds = await blockedIdsBy(userId);

  const existing = await findByPairKey(pairKey);
  if (existing) {
    const unread = await countUnread(existing, userId);
    return {
      conversation: toConversationResponse(existing, userId, unread, blockedIds),
      created: false,
    };
  }

  if (blockedIds.has(otherId.toLowerCase())) {
    throw new ApiError(403, 'Unblock this user to message them');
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
    return {
      conversation: toConversationResponse(winner, userId, unread, blockedIds),
      created: false,
    };
  }

  const created = await findByPairKey(pairKey);
  return { conversation: toConversationResponse(created, userId, 0, blockedIds), created: true };
}

export async function getUserConversations(userId) {
  const [conversations, blockedIds] = await Promise.all([
    Conversation.find({ participants: userId })
      .sort({ lastMessageAt: -1 })
      .populate('participants', USER_FIELDS),
    blockedIdsBy(userId),
  ]);

  const visible = conversations.filter((c) => !isHiddenRequest(c, userId, blockedIds));
  const counts = await Promise.all(visible.map((c) => countUnread(c, userId)));

  return visible.map((conversation, index) =>
    toConversationResponse(conversation, userId, counts[index], blockedIds),
  );
}

export async function getConversationView(conversationId, userId) {
  const conversation = await Conversation.findById(conversationId).populate(
    'participants',
    USER_FIELDS,
  );

  if (!conversation) return null;

  const [unread, blockedIds] = await Promise.all([
    countUnread(conversation, userId),
    blockedIdsBy(userId),
  ]);

  return toConversationResponse(conversation, userId, unread, blockedIds);
}

// One payload per participant, since "user" is always the other person.
// Someone who blocked the other person gets no live updates.
export async function getConversationUpdates(conversationId) {
  const conversation = await Conversation.findById(conversationId).populate(
    'participants',
    USER_FIELDS,
  );

  if (!conversation) return [];

  const updates = await Promise.all(
    conversation.participants.map(async (participant) => {
      const blockedIds = await blockedIdsBy(participant._id);
      const other = otherParticipant(conversation, participant._id);

      if (other && blockedIds.has(String(other._id))) return null;

      return {
        userId: String(participant._id),
        conversation: toConversationResponse(
          conversation,
          participant._id,
          await countUnread(conversation, participant._id),
          blockedIds,
        ),
      };
    }),
  );

  return updates.filter(Boolean);
}

function assertResolved(changed) {
  if (!changed) {
    throw new ApiError(409, 'This message request is no longer pending');
  }
}

export async function acceptConversation(conversation, userId) {
  if (await hasBlocked(userId, conversation.requestedBy)) {
    throw new ApiError(404, 'Conversation not found');
  }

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

export async function markConversationRead(conversation, userId) {
  const latest = await Message.findOne({
    conversation: conversation._id,
    hiddenFrom: { $ne: userId },
  })
    .sort({ _id: -1 })
    .select('_id');

  if (!latest) return null;

  await Conversation.updateOne(
    { _id: conversation._id },
    { $set: { [`lastRead.${userId}`]: latest._id } },
  );

  if (!(await receiptsEnabled(userId))) return null;

  const path = `receipts.${userId}`;
  const at = new Date();

  const result = await Conversation.updateOne(
    {
      _id: conversation._id,
      $or: [
        { [`${path}.message`]: { $exists: false } },
        { [`${path}.message`]: { $lt: latest._id } },
      ],
    },
    { $set: { [path]: { message: latest._id, at } } },
  );

  return result.modifiedCount ? { messageId: latest._id, at } : null;
}