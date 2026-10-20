import User from '../models/User.js';
import Conversation from '../models/Conversation.js';
import { pairKeyFor } from '../utils/conversationStatus.js';
import { blockedIdsBy } from '../utils/blocks.js';

const USER_FIELDS = 'username displayName avatar';
const OBJECT_ID = /^[a-f\d]{24}$/i;
const MAX_RESULTS = 10;

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export async function searchUsers(userId, query) {
  const term = query.trim().toLowerCase();
  const criteria = OBJECT_ID.test(term)
    ? { _id: term }
    : { username: { $regex: `^${escapeRegex(term)}` } };

  const users = await User.find({ $and: [criteria, { _id: { $ne: userId } }] })
    .select(USER_FIELDS)
    .sort({ username: 1 })
    .limit(MAX_RESULTS)
    .lean();

  if (users.length === 0) return [];

  const pairKeys = users.map((user) => pairKeyFor(userId, user._id));
  const [conversations, blockedIds] = await Promise.all([
    Conversation.find({ pairKey: { $in: pairKeys } })
      .select('pairKey status requestedBy')
      .lean(),
    blockedIdsBy(userId),
  ]);
  const byPair = new Map(conversations.map((conversation) => [conversation.pairKey, conversation]));

  return users.map((user) => {
    const conversation = byPair.get(pairKeyFor(userId, user._id));

    return {
      userId: user._id,
      username: user.username,
      displayName: user.displayName,
      avatar: user.avatar,
      blockedByMe: blockedIds.has(String(user._id)),
      conversation: conversation
        ? {
            _id: conversation._id,
            status: conversation.status ?? 'active',
            requestedByMe: String(conversation.requestedBy) === String(userId),
          }
        : null,
    };
  });
}