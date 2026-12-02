import CommunityMember from '../models/CommunityMember.js';
import Conversation from '../models/Conversation.js';
import { isId, reply } from './helpers.js';
import { communityRoom, userRoom } from './rooms.js';
import { openFilter } from '../utils/conversationStatus.js';
import { blockRelatedIds } from '../utils/blocks.js';

const OFFLINE_GRACE_MS = 5000;

const onlineUsers = new Set();
const offlineTimers = new Map();

function hasOpenSockets(io, userId) {
  return (io.of('/').adapter.rooms.get(userRoom(userId))?.size ?? 0) > 0;
}
export function isUserOnline(userId) {
  return onlineUsers.has(String(userId));
}
async function announce(io, userId, status) {
  try {
    const [memberships, conversations, related] = await Promise.all([
      CommunityMember.find({ user: userId }).select('community'),
      Conversation.find({ participants: userId, ...openFilter }).select('participants'),
      blockRelatedIds(userId),
    ]);

    for (const membership of memberships) {
      io.to(communityRoom(membership.community)).emit('presence:update', { userId, status });
    }

    // People in a DM with this user may not share a community room with them.
    for (const conversation of conversations) {
      for (const participant of conversation.participants) {
        if (String(participant) !== String(userId) && !related.has(String(participant))) {
          io.to(userRoom(participant)).emit('presence:update', { userId, status });
        }
      }
    }
  } catch (error) {
    console.error('Failed to announce presence:', error.message);
  }
}

export function trackPresence(io, socket) {
  const { userId } = socket.data;

  // Back within the grace period: others never saw them leave.
  clearTimeout(offlineTimers.get(userId));
  offlineTimers.delete(userId);

  if (!onlineUsers.has(userId)) {
    onlineUsers.add(userId);
    announce(io, userId, 'online');
  }

  // Lets a DM ask whether the other participant is online right now.
  socket.on('presence:check', async (payload, ack) => {
    try {
      const { conversationId } = payload ?? {};

      if (!isId(conversationId)) {
        return reply(ack, { ok: false, error: 'Conversation not found' });
      }

      const conversation = await Conversation.findOne({
        _id: conversationId,
        participants: userId,
        ...openFilter,
      }).select('participants');

      if (!conversation) {
        return reply(ack, { ok: false, error: 'Conversation not found' });
      }

      const other = conversation.participants.find((p) => String(p) !== String(userId));
      const related = await blockRelatedIds(userId);
      const visible = other && !related.has(String(other));

      reply(ack, {
        ok: true,
        userId: other ? String(other) : null,
        online: visible ? onlineUsers.has(String(other)) : false,
      });
    } catch (error) {
      console.error('presence:check failed:', error.message);
      reply(ack, { ok: false, error: 'Something went wrong' });
    }
  });

  socket.on('disconnect', () => {
    clearTimeout(offlineTimers.get(userId));

    offlineTimers.set(
      userId,
      setTimeout(() => {
        offlineTimers.delete(userId);

        if (hasOpenSockets(io, userId)) return;

        onlineUsers.delete(userId);
        announce(io, userId, 'offline');
      }, OFFLINE_GRACE_MS),
    );
  });
}

export async function sendPresenceSync(socket, communityId) {
  try {
    const members = await CommunityMember.find({ community: communityId }).select('user');
    const onlineUserIds = members.map((m) => String(m.user)).filter((id) => onlineUsers.has(id));

    socket.emit('presence:sync', { communityId: String(communityId), onlineUserIds });
  } catch (error) {
    console.error('Failed to send presence sync:', error.message);
  }
}