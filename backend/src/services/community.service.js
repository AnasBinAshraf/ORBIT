import Community from '../models/Community.js';
import CommunityMember from '../models/CommunityMember.js';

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
  } catch (error) {
    await Community.findByIdAndDelete(community._id);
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