export const BLOCKED_STATUSES = ['pending'];

export const openFilter = { status: { $nin: BLOCKED_STATUSES } };

export function isOpen(conversation) {
  return !BLOCKED_STATUSES.includes(conversation.status);
}

export function pairKeyFor(userId, otherId) {
  return [String(userId), String(otherId)].sort().join(':');
}