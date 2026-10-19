import Community from '../models/Community.js';
import CommunityMember from '../models/CommunityMember.js';
import CommunityBan from '../models/CommunityBan.js';
import ApiError from '../utils/ApiError.js';

export async function findCommunityByCode(code) {
  const community = await Community.findOne({ inviteCode: code });

  if (!community) {
    throw new ApiError(404, 'Invalid invite code');
  }

  return community;
}

export async function assertNotBanned(communityId, userId) {
  const banned = await CommunityBan.exists({ community: communityId, user: userId });

  if (banned) {
    throw new ApiError(403, 'You are banned from this community');
  }
}

export async function addMember(community, userId) {
  await assertNotBanned(community._id, userId);

  try {
    return await CommunityMember.create({
      community: community._id,
      user: userId,
      role: 'member',
    });
  } catch (error) {
    if (error.code === 11000) {
      throw new ApiError(409, 'You are already a member of this community');
    }
    throw error;
  }
}