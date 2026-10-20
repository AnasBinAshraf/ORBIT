import Conversation from '../models/Conversation.js';
import { isId, reply } from './helpers.js';
import { CONVERSATION_ROOM_PREFIX, conversationRoom } from './rooms.js';
import { openFilter } from '../utils/conversationStatus.js';

export function registerConversationHandlers(socket) {
  socket.on('conversation:join', async (payload, ack) => {
    try {
      const { conversationId } = payload ?? {};

      if (!isId(conversationId)) {
        return reply(ack, { ok: false, error: 'Conversation not found' });
      }

      const isParticipant = await Conversation.exists({
        _id: conversationId,
        participants: socket.data.userId,
        ...openFilter,
      });
      if (!isParticipant) {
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