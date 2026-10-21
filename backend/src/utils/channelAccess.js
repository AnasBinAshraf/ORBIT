import { ROLES } from '../models/CommunityMember.js';
import { CHANNEL_MIN_ROLES } from '../models/Channel.js';

const NO_TEAMS = new Set();

function rank(role) {
  return ROLES.indexOf(role);
}

function isStaff(role) {
  return rank(role) <= rank('admin');
}

export function canAccessChannel(role, channel, teamIds = NO_TEAMS) {
  if (channel.team) {
    return isStaff(role) || teamIds.has(String(channel.team));
  }

  return rank(role) <= rank(channel.minRole ?? 'member');
}

export function rolesWithAccess(minRole = 'member') {
  return ROLES.slice(0, rank(minRole) + 1);
}

export function hiddenMinRoles(role) {
  return CHANNEL_MIN_ROLES.filter((minRole) => rank(role) > rank(minRole));
}

export function readableFilter(role, teamIds = NO_TEAMS) {
  if (isStaff(role)) return {};

  return {
    $or: [
      { team: null, minRole: { $nin: hiddenMinRoles(role) } },
      { team: { $in: [...teamIds] } },
    ],
  };
}