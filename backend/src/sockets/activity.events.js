import { getIO } from './index.js';
import { communityRoom } from './rooms.js';

export function emitActivityNew(entry) {
  try {
    getIO().to(communityRoom(entry.community)).emit('activity:new', { entry });
  } catch (error) {
    console.error('Failed to emit activity:new:', error.message);
  }
}