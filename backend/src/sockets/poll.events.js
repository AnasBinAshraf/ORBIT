import { getIO } from './index.js';
import { channelRoom } from './rooms.js';

export function emitPollUpdated(channelId, messageId, poll) {
  try {
    getIO().to(channelRoom(channelId)).emit('poll:updated', {
      channelId: String(channelId),
      messageId: String(messageId),
      poll,
    });
  } catch (error) {
    console.error('Failed to emit poll:updated:', error.message);
  }
}