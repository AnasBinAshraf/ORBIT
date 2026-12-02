import Community from '../models/Community.js';
import CommunityMember from '../models/CommunityMember.js';
import CommunityBan from '../models/CommunityBan.js';
import JoinRequest from '../models/JoinRequest.js';

const PAGE_SIZE = 20;

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export async function searchCommunities(userId, { q, cursor }) {
  const bannedFrom = await CommunityBan.distinct('community', { user: userId });
  const idFilter = { $nin: bannedFrom };

  if (cursor) idFilter.$lt = cursor;

  const found = await Community.find({
    visibility: 'public',
    name: { $regex: escapeRegex(q), $options: 'i' },
    _id: idFilter,
  })
    .select('name description icon joinMode')
    .sort({ _id: -1 })
    .limit(PAGE_SIZE + 1)
    .lean();

  const page = found.slice(0, PAGE_SIZE);
  const ids = page.map((community) => community._id);

  const [counts, memberOf, requested] = await Promise.all([
    CommunityMember.aggregate([
      { $match: { community: { $in: ids } } },
      { $group: { _id: '$community', count: { $sum: 1 } } },
    ]),
    CommunityMember.distinct('community', { user: userId, community: { $in: ids } }),
    JoinRequest.distinct('community', { user: userId, community: { $in: ids } }),
  ]);

  const countById = new Map(counts.map((entry) => [String(entry._id), entry.count]));
  const members = new Set(memberOf.map(String));
  const pending = new Set(requested.map(String));

  const communities = page.map((community) => {
    const id = String(community._id);

    return {
      _id: community._id,
      name: community.name,
      description: community.description,
      icon: community.icon,
      joinMode: community.joinMode,
      memberCount: countById.get(id) ?? 0,
      status: members.has(id) ? 'member' : pending.has(id) ? 'pending' : 'none',
    };
  });

  return {
    communities,
    nextCursor: found.length > PAGE_SIZE ? String(page[page.length - 1]._id) : null,
  };
}