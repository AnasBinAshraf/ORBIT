import Channel from '../models/Channel.js';
import { getIO } from './index.js';
import { channelRoom, communityRoom, userRoom } from './rooms.js';

function emitToCommunity(communityId, event, payload) {
  try {
    getIO().to(communityRoom(communityId)).emit(event, payload);
  } catch (error) {
    console.error(`Failed to emit ${event}:`, error.message);
  }
}

export function emitMemberJoined(communityId, member) {
  emitToCommunity(communityId, 'member:joined', { communityId: String(communityId), member });
}

export function emitMemberUpdated(communityId, member) {
  emitToCommunity(communityId, 'member:updated', { communityId: String(communityId), member });
}

export function emitMemberLeft(communityId, userId) {
  emitToCommunity(communityId, 'member:left', {
    communityId: String(communityId),
    userId: String(userId),
  });
}

export async function removeUserFromCommunityRooms(communityId, userId) {
  try {
    const channels = await Channel.find({ community: communityId }).select('_id');
    const rooms = [communityRoom(communityId), ...channels.map((channel) => channelRoom(channel._id))];

    getIO().in(userRoom(userId)).socketsLeave(rooms);
  } catch (error) {
    console.error('Failed to remove user from rooms:', error.message);
  }
}

export function emitCommunityDeleted(communityId, channelIds) {
  try {
    const io = getIO();
    const rooms = [communityRoom(communityId), ...channelIds.map((id) => channelRoom(id))];

    io.to(communityRoom(communityId)).emit('community:deleted', {
      communityId: String(communityId),
    });
    io.in(rooms).socketsLeave(rooms);
  } catch (error) {
    console.error('Failed to emit community:deleted:', error.message);
  }
}