import { getIO } from './index.js';
import { channelRoom } from './rooms.js';

function emitToChannel(channelId, event, payload) {
  try {
    getIO().to(channelRoom(channelId)).emit(event, payload);
  } catch (error) {
    console.error(`Failed to emit ${event}:`, error.message);
  }
}

export function emitMessageNew(message) {
  emitToChannel(message.channel, 'message:new', { message });
}

export function emitMessageEdit(message) {
  emitToChannel(message.channel, 'message:edit', { message });
}

export function emitMessageDelete(channelId, messageId) {
  emitToChannel(channelId, 'message:delete', {
    channelId: String(channelId),
    messageId: String(messageId),
  });
}