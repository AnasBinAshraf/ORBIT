import { ROLES } from '../models/CommunityMember.js';
import { CHANNEL_MIN_ROLES } from '../models/Channel.js';

function rank(role) {
  return ROLES.indexOf(role);
}

export function canAccessChannel(role, channel) {
  return rank(role) <= rank(channel.minRole ?? 'member');
}

export function rolesWithAccess(minRole = 'member') {
  return ROLES.slice(0, rank(minRole) + 1);
}

export function hiddenMinRoles(role) {
  return CHANNEL_MIN_ROLES.filter((minRole) => rank(role) > rank(minRole));
}

export function readableFilter(role) {
  return { minRole: { $nin: hiddenMinRoles(role) } };
}