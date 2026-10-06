import mongoose from 'mongoose';
import CommunityMember from '../models/CommunityMember.js';
import ApiError from '../utils/ApiError.js';

export async function requireMember(req, res, next) {
  const { communityId } = req.params;

  if (!mongoose.isValidObjectId(communityId)) {
    throw new ApiError(404, 'Community not found');
  }

  const membership = await CommunityMember.findOne({
    community: communityId,
    user: req.user.id,
  });

  if (!membership) {
    throw new ApiError(404, 'Community not found');
  }

  req.membership = membership;
  next();
}