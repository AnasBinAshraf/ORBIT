import { getIO } from './index.js';
import { userRoom } from './rooms.js';
import { getConversationUpdates, getConversationView } from '../services/conversation.service.js';

// Tells both participants their conversation list changed (e.g. a new message arrived).
export async function emitConversationUpdated(conversationId) {
  try {
    const updates = await getConversationUpdates(conversationId);
    const io = getIO();

    for (const { userId, conversation } of updates) {
      io.to(userRoom(userId)).emit('conversation:updated', { conversation });
    }
  } catch (error) {
    console.error('Failed to emit conversation:updated:', error.message);
  }
}

export async function emitConversationRequest(conversationId, recipientId) {
  try {
    const conversation = await getConversationView(conversationId, recipientId);

    if (!conversation) return;

    getIO().to(userRoom(recipientId)).emit('conversation:request', { conversation });
  } catch (error) {
    console.error('Failed to emit conversation:request:', error.message);
  }
}

export function emitConversationDeclined(userIds, conversationId) {
  try {
    const io = getIO();

    for (const userId of userIds) {
      io.to(userRoom(userId)).emit('conversation:declined', {
        conversationId: String(conversationId),
      });
    }
  } catch (error) {
    console.error('Failed to emit conversation:declined:', error.message);
  }
}