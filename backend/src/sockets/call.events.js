import { getIO } from './index.js';
import { removeRing } from './call.state.js';
import { conversationIdOfKey, dmCallKey, userRoom } from './rooms.js';
import { dropDmCall, findDmCallKeysOfUser, listParticipants } from './voice.state.js';

const DEFAULT_ALONE_TIMEOUT_MS = 10 * 60 * 1000;

// One timer per DM call that currently has exactly one person in it.
const aloneTimers = new Map();

function aloneTimeoutMs() {
  const value = Number(process.env.DM_CALL_ALONE_TIMEOUT_MS);

  return Number.isFinite(value) && value > 0 ? value : DEFAULT_ALONE_TIMEOUT_MS;
}

function clearAloneTimer(key) {
  clearTimeout(aloneTimers.get(key));
  aloneTimers.delete(key);
}
// A call someone forgot about should not stay open forever. While exactly one
// person is in it we run a countdown; anything else cancels it.
function watchAloneTimer(key) {
  const count = listParticipants(key).length;

  if (count !== 1) return clearAloneTimer(key);

  // Already counting down: a camera toggle must not restart the clock.
  if (aloneTimers.has(key)) return;

  const timer = setTimeout(() => {
    aloneTimers.delete(key);

    if (listParticipants(key).length === 1) closeDmCall(conversationIdOfKey(key), 'ended');
  }, aloneTimeoutMs());

  timer.unref?.();
  aloneTimers.set(key, timer);
}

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

// Tells both users who is in the call right now. An empty list means it is over.
export function announceDmCall(key, members) {
  watchAloneTimer(key);

  try {
    const io = getIO();
    const payload = {
      conversationId: conversationIdOfKey(key),
      participants: listParticipants(key),
    };

    for (const memberId of members) io.to(userRoom(memberId)).emit('call:state', payload);
  } catch (error) {
    console.error('Failed to announce DM call:', error.message);
  }
}

// Tells one socket about every DM call it belongs to. A page that just loaded
// knows nothing, so this is how it finds out a call is still running.
export function syncDmCalls(socket) {
  for (const key of findDmCallKeysOfUser(socket.data.userId)) {
    socket.emit('call:state', {
      conversationId: conversationIdOfKey(key),
      participants: listParticipants(key),
    });
  }
}

// Force-closes a running DM call for everyone in it.
export function closeDmCall(conversationId, reason) {
  const key = dmCallKey(conversationId);
  const dropped = dropDmCall(key);

  if (!dropped) return;

  try {
    const io = getIO();
    const room = `voice:${key}`;

    for (const { socketId } of dropped.participants) {
      const socket = io.sockets.sockets.get(socketId);

      if (!socket) continue;

      socket.data.voiceChannelId = null;
      socket.leave(room);
      socket.emit('voice:closed', { channelId: key, reason });
    }

    announceDmCall(key, dropped.members);
  } catch (error) {
    console.error('Failed to close DM call:', error.message);
  }
}

// Ring or running call, whichever exists. Used when a block happens.
export function endConversationCall(conversationId) {
  if (!conversationId) return;

  const id = String(conversationId);

  // Neutral wording on purpose: the other person is never told about a block.
  endRing(id, 'cancelled');
  closeDmCall(id, 'ended');
}