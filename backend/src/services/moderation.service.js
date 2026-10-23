import mongoose from 'mongoose';
import CommunityMember from '../models/CommunityMember.js';
import CommunityBan from '../models/CommunityBan.js';
import ApiError from '../utils/ApiError.js';
import { outranks } from '../utils/permissions.js';
import { removeUserFromTeams } from './team.service.js';

const PERSON_FIELDS = 'username displayName avatar';

async function findModerationTarget(communityId, actorMembership, targetUserId) {
  if (!mongoose.isValidObjectId(targetUserId)) {
    throw new ApiError(404, 'That user is not a member of this community');
  }

  if (String(actorMembership.user) === String(targetUserId)) {
    throw new ApiError(400, 'You cannot moderate yourself');
  }

  const target = await CommunityMember.findOne({
    community: communityId,
    user: targetUserId,
  });

  if (!target) {
    throw new ApiError(404, 'That user is not a member of this community');
  }

  if (!outranks(actorMembership.role, target.role)) {
    throw new ApiError(403, 'You cannot moderate a member with an equal or higher role');
  }

  return target;
}

async function removeMembership(target) {
  const result = await CommunityMember.deleteOne({
    _id: target._id,
    role: { $ne: 'owner' },
  });

  if (result.deletedCount === 0) {
    throw new ApiError(409, 'Membership changed. Refresh and try again.');
  }
}

export async function kickMember(communityId, actorMembership, targetUserId) {
  const target = await findModerationTarget(communityId, actorMembership, targetUserId);

  await removeMembership(target);

  return removeUserFromTeams(communityId, target.user);
}

export async function banMember(communityId, actorMembership, targetUserId, reason) {
  const target = await findModerationTarget(communityId, actorMembership, targetUserId);

  try {
    await CommunityBan.create({
      community: communityId,
      user: targetUserId,
      bannedBy: actorMembership.user,
      reason,
    });
  } catch (error) {
    if (error.code === 11000) {
      throw new ApiError(409, 'That user is already banned');
    }
    throw error;
  }

  try {
    await removeMembership(target);
  } catch (error) {
    await CommunityBan.deleteOne({ community: communityId, user: targetUserId });
    throw error;
  }

  return removeUserFromTeams(communityId, target.user);
}

export async function listBans(communityId) {
  const bans = await CommunityBan.find({ community: communityId })
    .populate('user', PERSON_FIELDS)
    .populate('bannedBy', PERSON_FIELDS)
    .sort({ _id: -1 });

  return bans
    .filter((ban) => ban.user)
    .map((ban) => ({
      userId: ban.user._id,
      username: ban.user.username,
      displayName: ban.user.displayName,
      avatar: ban.user.avatar,
      reason: ban.reason,
      bannedAt: ban.createdAt,
      bannedBy: ban.bannedBy
        ? { userId: ban.bannedBy._id, username: ban.bannedBy.username }
        : null,
    }));
}

export async function unbanMember(communityId, userId) {
  if (!mongoose.isValidObjectId(userId)) {
    throw new ApiError(404, 'That user is not banned');
  }

  const ban = await CommunityBan.findOneAndDelete({ community: communityId, user: userId });

  if (!ban) {
    throw new ApiError(404, 'That user is not banned');
  }
}