import { emitToScope } from './project.events.js';

export function emitTaskCreated(task) {
  return emitToScope(task.community, task.team, 'task:created', {
    communityId: task.community,
    teamId: task.team,
    projectId: task.project,
    task,
  });
}

export function emitTaskUpdated(task) {
  return emitToScope(task.community, task.team, 'task:updated', {
    communityId: task.community,
    teamId: task.team,
    projectId: task.project,
    task,
  });
}

export function emitTaskDeleted(task) {
  return emitToScope(task.community, task.team, 'task:deleted', {
    communityId: String(task.community),
    teamId: task.team ? String(task.team) : null,
    projectId: String(task.project),
    taskId: String(task._id),
  });
}