import { getIO } from './index.js';
import { userRoom } from './rooms.js';
import { removeRing, findRingOfUser } from './call.state.js';

// Ends a ring and tells every device of both users, so no screen keeps ringing.
export function endRing(conversationId, reason) {
  const ring = removeRing(conversationId);

  if (!ring) return null;

  getIO()
    .to(userRoom(ring.callerId))
    .to(userRoom(ring.calleeId))
    .emit('call:ended', { conversationId, reason });

  return ring;
}
// Ends the ring between two users, if there is one. Used when a block happens.
export function endRingBetween(userId, otherId, reason = 'cancelled') {
  const ring = findRingOfUser(String(userId));

  if (!ring) return;

  const people = [ring.callerId, ring.calleeId];

  if (people.includes(String(userId)) && people.includes(String(otherId))) {
    endRing(ring.conversationId, reason);
  }
}