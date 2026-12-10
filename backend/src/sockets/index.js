import { Server } from 'socket.io';
import { env } from '../config/env.js';
import { authenticateSocket } from './auth.js';
import { registerChannelHandlers } from './channel.handlers.js';
import { registerCommunityHandlers } from './community.handlers.js';
import { registerTypingHandlers } from './typing.handlers.js';
import { registerVoiceHandlers } from './voice.handlers.js';
import { trackPresence } from './presence.js';
import { userRoom } from './rooms.js';
import { registerConversationHandlers } from './conversation.handlers.js';
import { registerCallHandlers } from './call.handlers.js';
let io = null;

export function initSocket(httpServer) {
  io = new Server(httpServer, {
    cors: { origin: env.ALLOWED_ORIGINS, credentials: true },
  });

  io.use(authenticateSocket);

  io.on('connection', (socket) => {
    socket.join(userRoom(socket.data.userId));
    trackPresence(io, socket);
    registerChannelHandlers(socket);
    registerCommunityHandlers(socket);
    registerConversationHandlers(socket);
    registerTypingHandlers(socket);
    registerVoiceHandlers(io, socket);
    registerCallHandlers(io, socket);
  });

  return io;
}

export function getIO() {
  if (!io) {
    throw new Error('Socket.IO has not been initialised');
  }
  return io;
}