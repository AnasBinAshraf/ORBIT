import { Server } from 'socket.io';
import { env } from '../config/env.js';
import { authenticateSocket } from './auth.js';
import { registerChannelHandlers } from './channel.handlers.js';
import { registerCommunityHandlers } from './community.handlers.js';
import { userRoom } from './rooms.js';
import { registerTypingHandlers } from './typing.handlers.js';

let io = null;

export function initSocket(httpServer) {
  io = new Server(httpServer, {
    cors: { origin: env.CLIENT_URL, credentials: true },
  });

  io.use(authenticateSocket);

  io.on('connection', (socket) => {
    socket.join(userRoom(socket.data.userId));
    registerChannelHandlers(socket);
    registerCommunityHandlers(socket);
    registerTypingHandlers(socket);
  });

  return io;
}

export function getIO() {
  if (!io) {
    throw new Error('Socket.IO has not been initialised');
  }
  return io;
}