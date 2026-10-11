import { getIO } from './index.js';
import { userRoom } from './rooms.js';

function emitToUsers(userIds, event, payload) {
  try {
    const io = getIO();
    for (const userId of userIds) {
      io.to(userRoom(userId)).emit(event, payload);
    }
  } catch (error) {
    console.error(`Failed to emit ${event}:`, error.message);
  }
}

export function emitCommunityAdded(userId, community) {
  emitToUsers([userId], 'community:added', { community });
}

export function emitCommunityRemoved(userIds, communityId) {
  emitToUsers(userIds, 'community:removed', { communityId: String(communityId) });
}