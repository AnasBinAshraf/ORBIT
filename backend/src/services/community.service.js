import Community from '../models/Community.js';
import CommunityMember, { ROLES } from '../models/CommunityMember.js';
import Channel from '../models/Channel.js';
import ApiError from '../utils/ApiError.js';
import mongoose from 'mongoose';
import ActivityLog from '../models/ActivityLog.js';
import { generateInviteCode } from '../utils/inviteCode.js';
import Message from '../models/Message.js';
import CommunityBan from '../models/CommunityBan.js';
import JoinRequest from '../models/JoinRequest.js';
import Project from '../models/Project.js';
import Task from '../models/Task.js';
import Team from '../models/Team.js';
import TeamMember from '../models/TeamMember.js';
import { addMember, findCommunityByCode } from './membership.service.js';
import { requestToJoin } from './joinRequest.service.js';
import { getCommunityUnread } from './unread.service.js';
import { deleteImage } from './upload.service.js';
import { deletePollsWhere } from '../utils/pollCleanup.js';
import { deleteSchedulesWhere } from '../utils/scheduleCleanup.js';
import { removeUserFromTeams, demoteLapsedLeaders } from './team.service.js';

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

  const active = memberships.filter((membership) => membership.community);
  const counts = await Promise.all(
    active.map((membership) => getCommunityUnread(membership.community._id, membership)),
  );

  return active.map((membership, index) => ({
    ...membership.community.toJSON(),
    role: membership.role,
    unreadCount: counts[index],
  }));
}

async function enterCommunity(community, userId) {
  if (community.joinMode === 'approval') {
    return requestToJoin(community, userId);
  }

  const membership = await addMember(community, userId);

  return { status: 'joined', community: { ...community.toJSON(), role: membership.role } };
}

export async function joinCommunity(code, userId) {
  const community = await findCommunityByCode(code);

  return enterCommunity(community, userId);
}

export async function joinPublicCommunity(communityId, userId) {
  if (!mongoose.isValidObjectId(communityId)) {
    throw new ApiError(404, 'Community not found');
  }

  const community = await Community.findOne({ _id: communityId, visibility: 'public' });

  if (!community) {
    throw new ApiError(404, 'Community not found');
  }

  return enterCommunity(community, userId);
}
export async function leaveCommunity(membership) {
  if (membership.role === 'owner') {
    throw new ApiError(400, 'Transfer ownership to another member before leaving');
  }

  await membership.deleteOne();

  return removeUserFromTeams(membership.community, membership.user);
}

export async function transferOwnership(communityId, currentMembership, newOwnerId) {
  if (String(currentMembership.user) === String(newOwnerId)) {
    throw new ApiError(400, 'You already own this community');
  }

  const target = await CommunityMember.findOne({
    community: communityId,
    user: newOwnerId,
  });

  if (!target) {
    throw new ApiError(404, 'That user is not a member of this community');
  }

  const session = await mongoose.startSession();

  try {
    await session.withTransaction(async () => {
      await CommunityMember.updateOne(
        { _id: currentMembership._id },
        { role: 'admin' },
        { session },
      );
      await CommunityMember.updateOne({ _id: target._id }, { role: 'owner' }, { session });
      await Community.updateOne({ _id: communityId }, { owner: newOwnerId }, { session });
    });
  } finally {
    await session.endSession();
  }
}

export async function getInviteCode(communityId) {
  const community = await Community.findById(communityId).select('+inviteCode');

  if (!community.inviteCode) {
    community.inviteCode = generateInviteCode();
    await community.save();
  }

  return community.inviteCode;
}

export async function deleteCommunity(communityId) {
  const community = await Community.findById(communityId).select('+iconPublicId');
  const session = await mongoose.startSession();

  try {
    await session.withTransaction(async () => {
      await deletePollsWhere({ community: communityId }, session);
      await deleteSchedulesWhere({ community: communityId }, session);
      await Channel.deleteMany({ community: communityId }, { session });
      await CommunityMember.deleteMany({ community: communityId }, { session });
      await ActivityLog.deleteMany({ community: communityId }, { session });
      await CommunityBan.deleteMany({ community: communityId }, { session });
      await JoinRequest.deleteMany({ community: communityId }, { session });
      await Project.deleteMany({ community: communityId }, { session });
      await Task.deleteMany({ community: communityId }, { session });
      await TeamMember.deleteMany({ community: communityId }, { session });
      await Team.deleteMany({ community: communityId }, { session });
      await Community.deleteOne({ _id: communityId }, { session });
    });
  } finally {
    await session.endSession();
  }

  if (community?.iconPublicId) await deleteImage(community.iconPublicId);
}
function toMemberResponse(membership) {
  return {
    userId: membership.user._id,
    username: membership.user.username,
    displayName: membership.user.displayName,
    avatar: membership.user.avatar,
    role: membership.role,
    joinedAt: membership.joinedAt,
  };
}

export async function getCommunityMember(communityId, userId) {
  const membership = await CommunityMember.findOne({
    community: communityId,
    user: userId,
  }).populate('user', 'username displayName avatar');

  return membership?.user ? toMemberResponse(membership) : null;
}

export async function getCommunityMembers(communityId) {
  const memberships = await CommunityMember.find({ community: communityId })
    .populate('user', 'username displayName avatar')
    .sort({ joinedAt: 1 });

  return memberships
    .filter((membership) => membership.user)
        .map(toMemberResponse)
    .sort((a, b) => ROLES.indexOf(a.role) - ROLES.indexOf(b.role));
}

export async function changeMemberRole(communityId, actorMembership, targetUserId, role) {
  if (!mongoose.isValidObjectId(targetUserId)) {
    throw new ApiError(404, 'That user is not a member of this community');
  }

  if (String(actorMembership.user) === String(targetUserId)) {
    throw new ApiError(400, 'You cannot change your own role');
  }

  const target = await CommunityMember.findOne({
    community: communityId,
    user: targetUserId,
  });

  if (!target) {
    throw new ApiError(404, 'That user is not a member of this community');
  }

  const result = await CommunityMember.updateOne(
    { _id: target._id, role: { $ne: 'owner' } },
    { role },
  );

  if (result.matchedCount === 0) {
    throw new ApiError(409, 'Ownership changed. Refresh and try again.');
  }
  
  return demoteLapsedLeaders(communityId, targetUserId, role);
}