import User from '../models/User.js';
import { isId } from './helpers.js';
import { channelRoom, conversationRoom } from './rooms.js';

async function getDisplayName(socket) {
  if (!socket.data.displayName) {
    const user = await User.findById(socket.data.userId).select('username displayName');
    socket.data.displayName = user ? user.displayName || user.username : null;
  }
  return socket.data.displayName;
}

// Typing can happen in a channel or a conversation; the payload says which.
function resolveTarget(payload) {
  const { channelId, conversationId } = payload ?? {};

  if (isId(channelId)) {
    return { key: 'channelId', id: channelId, room: channelRoom(channelId) };
  }

  if (isId(conversationId)) {
    return { key: 'conversationId', id: conversationId, room: conversationRoom(conversationId) };
  }

  return null;
}

function registerTypingEvent(socket, event, isTyping) {
  socket.on(event, async (payload) => {
    try {
      const target = resolveTarget(payload);
      if (!target) return;

      // Only sockets that already joined this room (membership was checked then) may broadcast.
      if (!socket.rooms.has(target.room)) return;

      const displayName = await getDisplayName(socket);
      if (!displayName) return;

      socket.to(target.room).emit('typing:update', {
        [target.key]: target.id,
        userId: socket.data.userId,
        displayName,
        isTyping,
      });
    } catch (error) {
      console.error(`${event} failed:`, error.message);
    }
  });
}

export function registerTypingHandlers(socket) {
  registerTypingEvent(socket, 'typing:start', true);
  registerTypingEvent(socket, 'typing:stop', false);
}