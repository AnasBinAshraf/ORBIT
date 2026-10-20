import Block from '../models/Block.js';

export async function blockedIdsBy(userId) {
  const ids = await Block.distinct('blocked', { blocker: userId });

  return new Set(ids.map(String));
}

export async function hasBlocked(blockerId, blockedId) {
  return Boolean(await Block.exists({ blocker: blockerId, blocked: blockedId }));
}

export async function blockRelatedIds(userId) {
  const rows = await Block.find({ $or: [{ blocker: userId }, { blocked: userId }] })
    .select('blocker blocked')
    .lean();

  return new Set(rows.flatMap((row) => [String(row.blocker), String(row.blocked)]));
}

export function otherParticipant(conversation, userId) {
  return conversation.participants.find((p) => String(p._id ?? p) !== String(userId));
}