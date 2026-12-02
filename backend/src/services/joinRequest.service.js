import mongoose from 'mongoose';
import Community from '../models/Community.js';
import CommunityMember from '../models/CommunityMember.js';
import JoinRequest from '../models/JoinRequest.js';
import ApiError from '../utils/ApiError.js';
import { addMember, assertNotBanned, findCommunityByCode } from './membership.service.js';

const PERSON_FIELDS = 'username displayName avatar';

function toPreview(community, memberCount) {
  return {
    _id: community._id,
    name: community.name,
    description: community.description,
    icon: community.icon,
    joinMode: community.joinMode,
    memberCount,
  };
}

function toRequestResponse(request) {
  return {
    userId: request.user._id,
    username: request.user.username,
    displayName: request.user.displayName,
    avatar: request.user.avatar,
    requestedAt: request.createdAt,
  };
}

async function summarize(community) {
  const memberCount = await CommunityMember.countDocuments({ community: community._id });

  return toPreview(community, memberCount);
}

async function takeRequest(communityId, userId) {
  if (!mongoose.isValidObjectId(userId)) {
    throw new ApiError(404, 'Join request not found');
  }

  const request = await JoinRequest.findOneAndDelete({ community: communityId, user: userId });

  if (!request) {
    throw new ApiError(404, 'Join request not found');
  }

  return request;
}

export async function previewCommunity(code, userId) {
  const community = await findCommunityByCode(code);

  await assertNotBanned(community._id, userId);

  const [isMember, isPending, summary] = await Promise.all([
    CommunityMember.exists({ community: community._id, user: userId }),
    JoinRequest.exists({ community: community._id, user: userId }),
    summarize(community),
  ]);

  return {
    community: summary,
    status: isMember ? 'member' : isPending ? 'pending' : 'none',
  };
}

export async function requestToJoin(community, userId) {
  await assertNotBanned(community._id, userId);

  const isMember = await CommunityMember.exists({ community: community._id, user: userId });

  if (isMember) {
    throw new ApiError(409, 'You are already a member of this community');
  }

  let request = null;

  try {
    const created = await JoinRequest.create({ community: community._id, user: userId });
    await created.populate('user', PERSON_FIELDS);
    request = toRequestResponse(created);
  } catch (error) {
    if (error.code !== 11000) throw error;
  }

  return { status: 'pending', community: await summarize(community), request };
}

export async function listJoinRequests(communityId) {
  const requests = await JoinRequest.find({ community: communityId })
    .populate('user', PERSON_FIELDS)
    .sort({ _id: 1 });

  return requests.filter((request) => request.user).map(toRequestResponse);
}

export async function approveRequest(communityId, userId) {
  const request = await takeRequest(communityId, userId);
  const community = await Community.findById(communityId);

  try {
    const membership = await addMember(community, userId);

    return { ...community.toJSON(), role: membership.role };
  } catch (error) {
    if (!(error instanceof ApiError)) {
      await JoinRequest.create({ community: communityId, user: request.user }).catch(() => {});
    }
    throw error;
  }
}

export async function rejectRequest(communityId, userId) {
  await takeRequest(communityId, userId);
}

export async function updateSettings(communityId, changes) {
  const community = await Community.findByIdAndUpdate(communityId, changes, {
    returnDocument: 'after',
  });

  return { joinMode: community.joinMode, visibility: community.visibility };
}