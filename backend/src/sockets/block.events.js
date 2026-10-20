import { getIO } from './index.js';
import { conversationRoom, userRoom } from './rooms.js';
import { getConversationView } from '../services/conversation.service.js';
import { emitConversationDeclined, emitConversationRequest } from './conversation.events.js';

export async function emitBlockChange(userId, conversationId, blocked) {
  if (!conversationId) return;

  try {
    const io = getIO();

    if (blocked) {
      io.in(userRoom(userId)).socketsLeave(conversationRoom(conversationId));
    }

    const view = await getConversationView(conversationId, userId);

    if (!view) return;

    const incomingRequest = view.status === 'pending' && !view.requestedByMe;

    if (incomingRequest && blocked) {
      emitConversationDeclined([userId], conversationId);
      return;
    }

    if (incomingRequest) {
      await emitConversationRequest(conversationId, userId);
      return;
    }

    io.to(userRoom(userId)).emit('conversation:updated', { conversation: view });
  } catch (error) {
    console.error('Failed to emit block change:', error.message);
  }
}