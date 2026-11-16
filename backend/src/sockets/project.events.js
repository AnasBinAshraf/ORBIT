import { getIO } from './index.js';
import { communityRoom, userRoom } from './rooms.js';
import { getTeamAudience } from './team.events.js';

export async function emitToScope(communityId, teamId, event, payload) {
  try {
    const io = getIO();

    if (!teamId) {
      io.to(communityRoom(communityId)).emit(event, payload);
      return;
    }

    const audience = await getTeamAudience(teamId, communityId);

    for (const userId of audience) {
      io.to(userRoom(userId)).emit(event, payload);
    }
  } catch (error) {
    console.error(`Failed to emit ${event}:`, error.message);
  }
}

function describe(project) {
  return {
    communityId: String(project.community),
    teamId: project.team ? String(project.team) : null,
    project: project.toJSON(),
  };
}

export function emitProjectCreated(project) {
  return emitToScope(project.community, project.team, 'project:created', describe(project));
}

export function emitProjectUpdated(project) {
  return emitToScope(project.community, project.team, 'project:updated', describe(project));
}