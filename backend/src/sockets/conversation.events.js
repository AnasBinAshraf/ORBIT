import { getIO } from './index.js';
import { userRoom } from './rooms.js';
import { getConversationUpdates, getConversationView } from '../services/conversation.service.js';
import { hasBlocked, otherParticipant } from '../utils/blocks.js';
import { receiptsEnabled } from '../utils/receipts.js';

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

export async function emitConversationRead(conversation, readerId, receipt) {
  try {
    const other = otherParticipant(conversation, readerId);

    if (!other) return;

    const recipientId = String(other._id ?? other);
    const [recipientOn, blockedByRecipient, blockedByReader] = await Promise.all([
      receiptsEnabled(recipientId),
      hasBlocked(recipientId, readerId),
      hasBlocked(readerId, recipientId),
    ]);

    if (!recipientOn || blockedByRecipient || blockedByReader) return;

    getIO().to(userRoom(recipientId)).emit('conversation:read', {
      conversationId: String(conversation._id),
      receipt: { messageId: String(receipt.messageId), at: receipt.at },
    });
  } catch (error) {
    console.error('Failed to emit conversation:read:', error.message);
  }
}