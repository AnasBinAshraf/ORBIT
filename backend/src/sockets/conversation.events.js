import { getIO } from './index.js';
import { userRoom } from './rooms.js';
import { getConversationUpdates } from '../services/conversation.service.js';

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