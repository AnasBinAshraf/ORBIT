import TeamMember from '../models/TeamMember.js';
import CommunityMember from '../models/CommunityMember.js';
import { getIO } from './index.js';
import { channelRoom, userRoom } from './rooms.js';
import { syncChannelAccess } from './channel.events.js';
import { getStaffIds } from '../services/notification.service.js';

function emitToUsers(userIds, event, payload) {
  try {
    const io = getIO();

    for (const userId of userIds) {
      io.to(userRoom(userId)).emit(event, payload);
    }
  } catch (error) {
    console.error(`Failed to emit ${event}:`, error.message);
  }
}

export async function getTeamAudience(teamId, communityId) {
  const [memberIds, staffIds] = await Promise.all([
    TeamMember.distinct('user', { team: teamId }),
    getStaffIds(communityId),
  ]);

  return new Set([...memberIds.map(String), ...staffIds]);
}

async function publish(teamId, communityId, event, extraUserIds = []) {
  try {
    const audience = await getTeamAudience(teamId, communityId);

    extraUserIds.forEach((userId) => audience.add(String(userId)));
    emitToUsers(audience, event, {
      communityId: String(communityId),
      teamId: String(teamId),
    });
  } catch (error) {
    console.error(`Failed to publish ${event}:`, error.message);
  }
}

export function emitTeamCreated(team) {
  return publish(team._id, team.community, 'team:created');
}

export function emitTeamUpdated(team) {
  return publish(team._id, team.community, 'team:updated');
}

export function emitTeamMembersChanged(teamId, communityId, extraUserIds) {
  return publish(teamId, communityId, 'team:members-changed', extraUserIds);
}

export async function emitTeamsMembersChanged(communityId, teamIds) {
  await Promise.all(teamIds.map((teamId) => emitTeamMembersChanged(teamId, communityId)));
}

export function emitTeamDeleted(team, audience, channelIds) {
  const rooms = channelIds.map((channelId) => channelRoom(channelId));
  const payload = { communityId: String(team.community), teamId: String(team._id) };

  emitToUsers(audience, 'team:deleted', payload);
  emitToUsers(audience, 'channel:access-changed', { communityId: payload.communityId });

  try {
    if (rooms.length > 0) getIO().in(rooms).socketsLeave(rooms);
  } catch (error) {
    console.error('Failed to clear team channel rooms:', error.message);
  }
}

export async function emitTeamChannelsChanged(teamId, communityId, removedChannelId = null) {
  try {
    if (removedChannelId) {
      const room = channelRoom(removedChannelId);

      getIO().in(room).socketsLeave(room);
    }

    const audience = await getTeamAudience(teamId, communityId);

    emitToUsers(audience, 'channel:access-changed', { communityId: String(communityId) });
  } catch (error) {
    console.error('Failed to publish team channel change:', error.message);
  }
}

export async function refreshUserAccess(communityId, userId) {
  try {
    const membership = await CommunityMember.findOne({
      community: communityId,
      user: userId,
    }).select('role');

    if (membership) await syncChannelAccess(communityId, userId, membership.role);
  } catch (error) {
    console.error('Failed to refresh user access:', error.message);
  }
}