import { getIO } from './index.js';
import { communityRoom } from './rooms.js';

function emitToCommunity(communityId, event, payload) {
  try {
    getIO().to(communityRoom(communityId)).emit(event, payload);
  } catch (error) {
    console.error(`Failed to emit ${event}:`, error.message);
  }
}

export function emitTaskCreated(task) {
  emitToCommunity(task.community, 'task:created', {
    communityId: task.community,
    projectId: task.project,
    task,
  });
}

export function emitTaskUpdated(task) {
  emitToCommunity(task.community, 'task:updated', {
    communityId: task.community,
    projectId: task.project,
    task,
  });
}

export function emitTaskDeleted(task) {
  emitToCommunity(task.community, 'task:deleted', {
    communityId: String(task.community),
    projectId: String(task.project),
    taskId: String(task._id),
  });
}