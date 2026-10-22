import TeamMember from '../models/TeamMember.js';
import { rolesWithAccess } from './channelAccess.js';

export async function getUserTeamIds(communityId, userId) {
  const ids = await TeamMember.distinct('team', { community: communityId, user: userId });

  return new Set(ids.map(String));
}

export async function channelReaderFilter(channel) {
  if (!channel.team) {
    return { community: channel.community, role: { $in: rolesWithAccess(channel.minRole) } };
  }

  const teamUserIds = await TeamMember.distinct('user', { team: channel.team });

  return {
    community: channel.community,
    $or: [{ role: { $in: rolesWithAccess('admin') } }, { user: { $in: teamUserIds } }],
  };
}