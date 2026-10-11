export const CHANNEL_ROOM_PREFIX = 'channel:';

export function channelRoom(channelId) {
  return `${CHANNEL_ROOM_PREFIX}${channelId}`;
}