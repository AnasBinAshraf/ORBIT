import TeamMember from '../models/TeamMember.js';

export async function getUserTeamIds(communityId, userId) {
  const ids = await TeamMember.distinct('team', { community: communityId, user: userId });

  return new Set(ids.map(String));
}