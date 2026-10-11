export const CHANNEL_ROOM_PREFIX = 'channel:';
export const COMMUNITY_ROOM_PREFIX = 'community:';

export function channelRoom(channelId) {
  return `${CHANNEL_ROOM_PREFIX}${channelId}`;
}

export function communityRoom(communityId) {
  return `${COMMUNITY_ROOM_PREFIX}${communityId}`;
}

export function userRoom(userId) {
  return `user:${userId}`;
}