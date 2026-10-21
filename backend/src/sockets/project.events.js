import { getIO } from './index.js';
import { communityRoom } from './rooms.js';

function emitToCommunity(communityId, event, payload) {
  try {
    getIO().to(communityRoom(communityId)).emit(event, payload);
  } catch (error) {
    console.error(`Failed to emit ${event}:`, error.message);
  }
}

export function emitProjectCreated(project) {
  emitToCommunity(project.community, 'project:created', {
    communityId: String(project.community),
    project: project.toJSON(),
  });
}

export function emitProjectUpdated(project) {
  emitToCommunity(project.community, 'project:updated', {
    communityId: String(project.community),
    project: project.toJSON(),
  });
}