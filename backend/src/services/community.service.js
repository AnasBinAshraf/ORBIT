import Community from '../models/Community.js';
import CommunityMember from '../models/CommunityMember.js';
import Channel from '../models/Channel.js';

export async function createCommunity({ name, description }, ownerId) {
  const community = await Community.create({
    name,
    description,
    owner: ownerId,
  });

  try {
    await CommunityMember.create({
      community: community._id,
      user: ownerId,
      role: 'owner',
    });

    await Channel.create({
      community: community._id,
      name: 'general',
      description: 'General discussion',
      createdBy: ownerId,
    });
  } catch (error) {
    await Promise.all([
      CommunityMember.deleteMany({ community: community._id }),
      Channel.deleteMany({ community: community._id }),
      Community.findByIdAndDelete(community._id),
    ]);
    throw error;
  }

  return community;
}

export async function getUserCommunities(userId) {
  const memberships = await CommunityMember.find({ user: userId })
    .populate('community')
    .sort({ joinedAt: 1 });

  return memberships
    .filter((membership) => membership.community)
    .map((membership) => ({
      ...membership.community.toJSON(),
      role: membership.role,
    }));
}