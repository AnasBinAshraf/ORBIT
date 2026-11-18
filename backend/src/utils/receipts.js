import User from '../models/User.js';

export async function receiptsEnabled(userId) {
  const user = await User.findById(userId).select('readReceipts').lean();

  return Boolean(user) && user.readReceipts !== false;
}

export function receiptFor(conversation, userId, other, blockedIds) {
  const viewer = conversation.participants.find((p) => String(p._id) === String(userId));

  if (!viewer || !other) return null;
  if (viewer.readReceipts === false || other.readReceipts === false) return null;
  if (blockedIds.has(String(other._id))) return null;

  const entry = conversation.receipts?.get(String(other._id));

  return entry?.message ? { messageId: entry.message, at: entry.at } : null;
}