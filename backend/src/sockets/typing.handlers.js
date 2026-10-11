import User from '../models/User.js';
import { isId } from './helpers.js';
import { channelRoom } from './rooms.js';

async function getDisplayName(socket) {
  if (!socket.data.displayName) {
    const user = await User.findById(socket.data.userId).select('username displayName');
    socket.data.displayName = user ? user.displayName || user.username : null;
  }
  return socket.data.displayName;
}

function registerTypingEvent(socket, event, isTyping) {
  socket.on(event, async (payload) => {
    try {
      const { channelId } = payload ?? {};

      if (!isId(channelId)) return;

      const room = channelRoom(channelId);

      // Only sockets that already joined this channel (membership was checked then) may broadcast.
      if (!socket.rooms.has(room)) return;

      const displayName = await getDisplayName(socket);
      if (!displayName) return;

      socket.to(room).emit('typing:update', {
        channelId,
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