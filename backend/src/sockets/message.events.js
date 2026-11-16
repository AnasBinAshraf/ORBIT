import { getIO } from './index.js';
import { channelRoom, conversationRoom } from './rooms.js';

function emitToRoom(room, event, payload) {
  try {
    getIO().to(room).emit(event, payload);
  } catch (error) {
    console.error(`Failed to emit ${event}:`, error.message);
  }
}

export function emitMessageNew(message) {
  emitToRoom(channelRoom(message.channel), 'message:new', { message });
}

export function emitMessageEdit(message) {
  emitToRoom(channelRoom(message.channel), 'message:edit', { message });
}

export function emitMessageDelete(channelId, messageId) {
  emitToRoom(channelRoom(channelId), 'message:delete', {
    channelId: String(channelId),
    messageId: String(messageId),
  });
}

export function emitConversationMessageNew(message) {
  emitToRoom(conversationRoom(message.conversation), 'message:new', { message });
}

export function emitConversationMessageEdit(message) {
  emitToRoom(conversationRoom(message.conversation), 'message:edit', { message });
}

export function emitConversationMessageDelete(conversationId, messageId) {
  emitToRoom(conversationRoom(conversationId), 'message:delete', {
    conversationId: String(conversationId),
    messageId: String(messageId),
  });
}

export function emitMessageReaction(message) {
  emitToRoom(channelRoom(message.channel), 'message:reaction', {
    channelId: String(message.channel),
    messageId: String(message._id),
    reactions: message.reactions,
  });
}

export function emitConversationMessageReaction(message) {
  emitToRoom(conversationRoom(message.conversation), 'message:reaction', {
    conversationId: String(message.conversation),
    messageId: String(message._id),
    reactions: message.reactions,
  });
}

export function emitMessageTombstone(message) {
  emitToRoom(channelRoom(message.channel), 'message:tombstone', { message });
}

export function emitConversationMessageTombstone(message) {
  emitToRoom(conversationRoom(message.conversation), 'message:tombstone', { message });
}