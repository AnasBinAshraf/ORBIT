export const CHANNEL_ROOM_PREFIX = 'channel:';
export const COMMUNITY_ROOM_PREFIX = 'community:';
export const CONVERSATION_ROOM_PREFIX = 'conversation:';

export function channelRoom(channelId) {
  return `${CHANNEL_ROOM_PREFIX}${channelId}`;
}

export function communityRoom(communityId) {
  return `${COMMUNITY_ROOM_PREFIX}${communityId}`;
}

export function conversationRoom(conversationId) {
  return `${CONVERSATION_ROOM_PREFIX}${conversationId}`;
}

export function userRoom(userId) {
  return `user:${userId}`;
}

export function voiceRoom(channelId) {
  return `voice:${channelId}`;
}

const DM_CALL_PREFIX = 'dm:';

export function dmCallKey(conversationId) {
  return `${DM_CALL_PREFIX}${conversationId}`;
}

export function isDmCallKey(key) {
  return typeof key === 'string' && key.startsWith(DM_CALL_PREFIX);
}

export function conversationIdOfKey(key) {
  return key.slice(DM_CALL_PREFIX.length);
}