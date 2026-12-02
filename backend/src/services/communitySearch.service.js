import Community from '../models/Community.js';
import CommunityMember from '../models/CommunityMember.js';
import CommunityBan from '../models/CommunityBan.js';
import JoinRequest from '../models/JoinRequest.js';

const PAGE_SIZE = 10;

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export async function searchCommunities(userId, { q, offset }) {
  const bannedFrom = await CommunityBan.distinct('community', { user: userId });

  const found = await Community.aggregate([
    {
      $match: {
        visibility: 'public',
        _id: { $nin: bannedFrom },
        name: { $regex: `(^|\\s)${escapeRegex(q)}`, $options: 'i' },
      },
    },
    {
      $lookup: {
        from: CommunityMember.collection.name,
        localField: '_id',
        foreignField: 'community',
        pipeline: [{ $count: 'total' }],
        as: 'counted',
      },
    },
    {
      $addFields: {
        memberCount: { $ifNull: [{ $arrayElemAt: ['$counted.total', 0] }, 0] },
      },
    },
    { $sort: { memberCount: -1, _id: -1 } },
    { $skip: offset },
    { $limit: PAGE_SIZE + 1 },
    { $project: { name: 1, description: 1, icon: 1, joinMode: 1, memberCount: 1 } },
  ]);

  const page = found.slice(0, PAGE_SIZE);
  const ids = page.map((community) => community._id);

  const [memberOf, requested] = await Promise.all([
    CommunityMember.distinct('community', { user: userId, community: { $in: ids } }),
    JoinRequest.distinct('community', { user: userId, community: { $in: ids } }),
  ]);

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
      memberCount: community.memberCount,
      status: members.has(id) ? 'member' : pending.has(id) ? 'pending' : 'none',
    };
  });

  return {
    communities,
    nextOffset: found.length > PAGE_SIZE ? offset + PAGE_SIZE : null,
  };
}