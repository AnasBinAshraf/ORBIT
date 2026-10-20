import Conversation from '../models/Conversation.js';
import { isId, reply } from './helpers.js';
import { CONVERSATION_ROOM_PREFIX, conversationRoom } from './rooms.js';
import { openFilter } from '../utils/conversationStatus.js';
import { hasBlocked, otherParticipant } from '../utils/blocks.js';

export function registerConversationHandlers(socket) {
  socket.on('conversation:join', async (payload, ack) => {
    try {
      const { conversationId } = payload ?? {};

      if (!isId(conversationId)) {
        return reply(ack, { ok: false, error: 'Conversation not found' });
      }

      const conversation = await Conversation.findOne({
        _id: conversationId,
        participants: socket.data.userId,
        ...openFilter,
      }).select('participants');

      const other = conversation && otherParticipant(conversation, socket.data.userId);

      if (!conversation || (other && (await hasBlocked(socket.data.userId, other)))) {
        return reply(ack, { ok: false, error: 'Conversation not found' });
      }

      const room = conversationRoom(conversationId);

      for (const current of [...socket.rooms]) {
        if (current.startsWith(CONVERSATION_ROOM_PREFIX) && current !== room) {
          socket.leave(current);
        }
      }

      await socket.join(room);
      reply(ack, { ok: true });
    } catch (error) {
      console.error('conversation:join failed:', error.message);
      reply(ack, { ok: false, error: 'Something went wrong' });
    }
  });

  socket.on('conversation:leave', async (payload, ack) => {
    try {
      const { conversationId } = payload ?? {};

      if (isId(conversationId)) {
        await socket.leave(conversationRoom(conversationId));
      }

      reply(ack, { ok: true });
    } catch (error) {
      console.error('conversation:leave failed:', error.message);
      reply(ack, { ok: false, error: 'Something went wrong' });
    }
  });
}