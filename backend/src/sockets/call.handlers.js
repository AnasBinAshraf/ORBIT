import Conversation from '../models/Conversation.js';
import User from '../models/User.js';
import { hasBlocked, otherParticipant } from '../utils/blocks.js';
import { openFilter } from '../utils/conversationStatus.js';
import { endRing } from './call.events.js';
import { createRing, findRingOfUser, getRing, removeRing } from './call.state.js';
import { isId, reply } from './helpers.js';
import { userRoom } from './rooms.js';
import { findChannelOfUser } from './voice.state.js';

export function registerCallHandlers(io, socket) {
  const { userId } = socket.data;

  socket.on('call:invite', async (payload, ack) => {
    try {
      const { conversationId, video } = payload ?? {};

      if (!isId(conversationId) || typeof video !== 'boolean') {
        return reply(ack, { ok: false, error: 'Conversation not found' });
      }

      const [conversation, caller] = await Promise.all([
        Conversation.findOne({
          _id: conversationId,
          participants: userId,
          ...openFilter,
        }).select('participants'),
        User.findById(userId).select('username displayName avatar'),
      ]);

      const other = conversation && otherParticipant(conversation, userId);
      const calleeId = other ? String(other) : null;

      if (!caller || !calleeId) {
  return reply(ack, { ok: false, error: 'Conversation not found' });
}

const [callerBlocked, calleeBlocked] = await Promise.all([
  hasBlocked(userId, calleeId),
  hasBlocked(calleeId, userId),
]);

if (callerBlocked) {
  return reply(ack, { ok: false, error: 'Conversation not found' });
}

// Don't reveal that they blocked us; it looks the same as being offline.
if (calleeBlocked) {
  return reply(ack, { ok: false, error: 'They are not online right now' });
}

      const devices = await io.in(userRoom(calleeId)).fetchSockets();

      // Everything below is synchronous, so two invites can't slip past these checks.
      if (!socket.connected) return;

      if (findRingOfUser(userId)) {
        return reply(ack, { ok: false, error: 'You are already in a call' });
      }

      if (devices.length === 0) {
        return reply(ack, { ok: false, error: 'They are not online right now' });
      }

      if (findRingOfUser(calleeId) || findChannelOfUser(calleeId)) {
        return reply(ack, { ok: false, busy: true, error: 'They are on another call' });
      }

      createRing(
        {
          conversationId,
          callerId: userId,
          calleeId,
          video,
          caller: {
            userId,
            username: caller.username,
            displayName: caller.displayName,
            avatar: caller.avatar,
          },
        },
        () => endRing(conversationId, 'missed'),
      );

      io.to(userRoom(calleeId)).emit('call:incoming', {
        conversationId,
        video,
        caller: getRing(conversationId).caller,
      });
      reply(ack, { ok: true });
    } catch (error) {
      console.error('call:invite failed:', error.message);
      reply(ack, { ok: false, error: 'Something went wrong' });
    }
  });

  socket.on('call:accept', (payload, ack) => {
    const ring = getRing(payload?.conversationId);

    if (!ring || ring.calleeId !== userId) {
      return reply(ack, { ok: false, error: 'This call is no longer available' });
    }

    removeRing(ring.conversationId);

    // socket.to() skips the accepting device, so only the others are dismissed.
    socket.to(userRoom(userId)).emit('call:ended', {
      conversationId: ring.conversationId,
      reason: 'answered-elsewhere',
    });
    io.to(userRoom(ring.callerId)).emit('call:accepted', {
      conversationId: ring.conversationId,
      video: ring.video,
    });
    reply(ack, { ok: true, video: ring.video });
  });

  socket.on('call:decline', (payload, ack) => {
    const ring = getRing(payload?.conversationId);

    if (!ring || ring.calleeId !== userId) {
      return reply(ack, { ok: false, error: 'This call is no longer available' });
    }

    endRing(ring.conversationId, 'declined');
    reply(ack, { ok: true });
  });

  socket.on('call:cancel', (payload, ack) => {
    const ring = getRing(payload?.conversationId);

    if (!ring || ring.callerId !== userId) {
      return reply(ack, { ok: false, error: 'This call is no longer available' });
    }

    endRing(ring.conversationId, 'cancelled');
    reply(ack, { ok: true });
  });

  // If the caller's last device disappears, nobody is left to hang up.
  // A callee going offline is left to the timeout.
  socket.on('disconnect', async () => {
    const ring = findRingOfUser(userId);

    if (!ring || ring.callerId !== userId) return;

    try {
      const remaining = await io.in(userRoom(userId)).fetchSockets();

      if (remaining.length === 0) endRing(ring.conversationId, 'cancelled');
    } catch (error) {
      console.error('call disconnect cleanup failed:', error.message);
    }
  });
}