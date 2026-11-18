import Community from '../models/Community.js';
import CommunityMember from '../models/CommunityMember.js';
import User from '../models/User.js';
import ApiError from '../utils/ApiError.js';
import { deleteImage, uploadCommunityIcon } from './upload.service.js';

function toDetails(community) {
  return {
    _id: String(community._id),
    name: community.name,
    description: community.description,
    icon: community.icon,
  };
}

export async function getCommunityProfile(communityId) {
  const community = await Community.findById(communityId).select('owner');

  if (!community) {
    throw new ApiError(404, 'Community not found');
  }

  const [memberCount, owner] = await Promise.all([
    CommunityMember.countDocuments({ community: communityId }),
    User.findById(community.owner).select('username displayName avatar'),
  ]);

  return {
    memberCount,
    owner: owner
      ? {
          userId: owner._id,
          username: owner.username,
          displayName: owner.displayName,
          avatar: owner.avatar,
        }
      : null,
  };
}

export async function updateCommunityDetails(communityId, changes) {
  const community = await Community.findByIdAndUpdate(communityId, changes, {
    returnDocument: 'after',
    runValidators: true,
  });

  if (!community) {
    throw new ApiError(404, 'Community not found');
  }

  return toDetails(community);
}

export async function updateCommunityIcon(communityId, file) {
  const community = await Community.findById(communityId).select('+iconPublicId');

  if (!community) {
    throw new ApiError(404, 'Community not found');
  }

  const uploaded = await uploadCommunityIcon(file);
  const previousId = community.iconPublicId;

  community.icon = uploaded.url;
  community.iconPublicId = uploaded.publicId;

  try {
    await community.save();
  } catch (error) {
    await deleteImage(uploaded.publicId);
    throw error;
  }

  if (previousId) await deleteImage(previousId);

  return toDetails(community);
}

export async function removeCommunityIcon(communityId) {
  const community = await Community.findById(communityId).select('+iconPublicId');

  if (!community) {
    throw new ApiError(404, 'Community not found');
  }

  const previousId = community.iconPublicId;

  community.icon = '';
  community.iconPublicId = '';
  await community.save();

  if (previousId) await deleteImage(previousId);

  return toDetails(community);
}