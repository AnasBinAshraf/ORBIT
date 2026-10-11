import CommunityMember from '../models/CommunityMember.js';
import { communityRoom, userRoom } from './rooms.js';

const OFFLINE_GRACE_MS = 5000;

const onlineUsers = new Set();
const offlineTimers = new Map();

function hasOpenSockets(io, userId) {
  return (io.of('/').adapter.rooms.get(userRoom(userId))?.size ?? 0) > 0;
}

async function announce(io, userId, status) {
  try {
    const memberships = await CommunityMember.find({ user: userId }).select('community');

    for (const membership of memberships) {
      io.to(communityRoom(membership.community)).emit('presence:update', { userId, status });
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