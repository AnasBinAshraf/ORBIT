import { getIO } from './index.js';
import { channelRoom } from './rooms.js';

export function emitScheduleUpdated(channelId, messageId, schedule) {
  try {
    getIO().to(channelRoom(channelId)).emit('schedule:updated', {
      channelId: String(channelId),
      messageId: String(messageId),
      schedule,
    });
  } catch (error) {
    console.error('Failed to emit schedule:updated:', error.message);
  }
}