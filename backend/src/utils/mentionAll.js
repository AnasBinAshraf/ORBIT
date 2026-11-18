import CommunityMember from '../models/CommunityMember.js';

export const RESERVED_MENTIONS = new Set(['everyone', 'all']);

const EVERYONE_PATTERN = /(?:^|\s)@(?:everyone|all)(?![a-z0-9_])/i;
const STAFF_ROLES = ['owner', 'admin', 'moderator'];

export async function resolveMentionsAll(channel, content, userId) {
  if (!EVERYONE_PATTERN.test(content)) return false;

  const member = await CommunityMember.findOne({
    community: channel.community,
    user: userId,
  })
    .select('role')
    .lean();

  return Boolean(member) && STAFF_ROLES.includes(member.role);
}