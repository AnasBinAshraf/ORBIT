export const RING_TIMEOUT_MS = 30_000;

// conversationId -> ring
const rings = new Map();
// userId -> conversationId (set for both caller and callee)
const ringOfUser = new Map();

export function getRing(conversationId) {
  return rings.get(conversationId) ?? null;
}

export function findRingOfUser(userId) {
  const conversationId = ringOfUser.get(userId);

  return conversationId ? (rings.get(conversationId) ?? null) : null;
}

export function createRing({ conversationId, callerId, calleeId, video, caller }, onTimeout) {
  const ring = {
    conversationId,
    callerId,
    calleeId,
    video,
    caller,
    timer: setTimeout(onTimeout, RING_TIMEOUT_MS),
  };

  rings.set(conversationId, ring);
  ringOfUser.set(callerId, conversationId);
  ringOfUser.set(calleeId, conversationId);

  return ring;
}

export function removeRing(conversationId) {
  const ring = rings.get(conversationId);

  if (!ring) return null;

  clearTimeout(ring.timer);
  rings.delete(conversationId);
  ringOfUser.delete(ring.callerId);
  ringOfUser.delete(ring.calleeId);

  return ring;
}

const JOIN_GRACE_MS = 20_000;

// userId -> { conversationId, timer }. Set when a call is accepted and used up
// by that user's voice:join. It also keeps them "busy" in between.
const joinGrants = new Map();

export function grantJoin(userId, conversationId) {
  clearTimeout(joinGrants.get(userId)?.timer);

  const timer = setTimeout(() => joinGrants.delete(userId), JOIN_GRACE_MS);

  joinGrants.set(userId, { conversationId, timer });
}

export function consumeJoin(userId, conversationId) {
  const grant = joinGrants.get(userId);

  if (!grant || grant.conversationId !== conversationId) return false;

  clearTimeout(grant.timer);
  joinGrants.delete(userId);
  return true;
}

export function hasPendingJoin(userId) {
  return joinGrants.has(userId);
}