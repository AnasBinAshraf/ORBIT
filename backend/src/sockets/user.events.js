import CommunityMember from '../models/CommunityMember.js';
import Conversation from '../models/Conversation.js';
import { getIO } from './index.js';
import { communityRoom, userRoom } from './rooms.js';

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

export async function emitUserUpdated(user) {
  try {
    const userId = String(user._id);

    const [memberships, conversations] = await Promise.all([
      CommunityMember.find({ user: userId }).select('community'),
      Conversation.find({ participants: userId }).select('participants'),
    ]);

    const rooms = new Set([userRoom(userId)]);

    for (const membership of memberships) {
      rooms.add(communityRoom(membership.community));
    }

    for (const conversation of conversations) {
      for (const participant of conversation.participants) {
        rooms.add(userRoom(participant));
      }
    }

    getIO()
      .to([...rooms])
      .emit('user:updated', {
        user: {
          userId,
          displayName: user.displayName,
          avatar: user.avatar ?? '',
          bio: user.bio ?? '',
        },
      });
  } catch (error) {
    console.error('Failed to emit user:updated:', error.message);
  }
}