import {
  createCommunity,
  getUserCommunities,
  joinCommunity,
  leaveCommunity,
  transferOwnership,
  getInviteCode,
  deleteCommunity,
  getCommunityMembers,
  getCommunityMember,
  changeMemberRole,
} from '../services/community.service.js';
import { getChannels } from '../services/channel.service.js';
import {
  emitMemberJoined,
  emitMemberUpdated,
  emitMemberLeft,
  emitCommunityDeleted,
  removeUserFromCommunityRooms,
} from '../sockets/member.events.js';
import CommunityMember from '../models/CommunityMember.js';
import { emitCommunityAdded, emitCommunityRemoved } from '../sockets/user.events.js';
import { logActivity } from '../utils/logActivity.js';
import { syncChannelAccess } from '../sockets/channel.events.js';

async function broadcastMemberUpdate(communityId, userId) {
  try {
    const member = await getCommunityMember(communityId, userId);
    if (member) emitMemberUpdated(communityId, member);
  } catch (error) {
    console.error('Failed to broadcast member update:', error.message);
  }
}

export async function create(req, res) {
  const community = await createCommunity(req.body, req.user.id);

  emitCommunityAdded(req.user.id, { ...community.toJSON(), role: 'owner' });
  res.status(201).json({ community });
}

export async function list(req, res) {
  const communities = await getUserCommunities(req.user.id);

  res.json({ communities });
}

export async function join(req, res) {
  const community = await joinCommunity(req.body.code, req.user.id);

  try {
    const member = await getCommunityMember(community._id, req.user.id);
    if (member) emitMemberJoined(community._id, member);
  } catch (error) {
    console.error('Failed to broadcast member join:', error.message);
  }

  await logActivity(community._id, 'member_joined', req.user.id);

  res.status(201).json({ community });
}

export async function leave(req, res) {
  const { communityId } = req.params;
  const userId = req.user.id;

  await leaveCommunity(req.membership);

  emitMemberLeft(communityId, userId);
  emitCommunityRemoved([userId], communityId);
  await logActivity(communityId, 'member_left', userId);
  await removeUserFromCommunityRooms(communityId, userId);

  res.status(204).send();
}

export async function transferOwner(req, res) {
  const { communityId } = req.params;

  await transferOwnership(communityId, req.membership, req.body.userId);

  await Promise.all([
    broadcastMemberUpdate(communityId, req.user.id),
    broadcastMemberUpdate(communityId, req.body.userId),
  ]);
  await logActivity(communityId, 'ownership_transferred', req.user.id, {
    targetId: req.body.userId,
  });

  res.status(204).send();
}

export async function showInviteCode(req, res) {
  const inviteCode = await getInviteCode(req.params.communityId);

  res.json({ inviteCode });
}

export async function remove(req, res) {
  const { communityId } = req.params;
  const [channels, memberships] = await Promise.all([
    getChannels(communityId),
    CommunityMember.find({ community: communityId }).select('user'),
  ]);

  await deleteCommunity(communityId);

  emitCommunityDeleted(
    communityId,
    channels.map((channel) => channel._id),
  );
  emitCommunityRemoved(
    memberships.map((m) => m.user),
    communityId,
  );

  res.status(204).send();
}

export async function listMembers(req, res) {
  const members = await getCommunityMembers(req.params.communityId);

  res.json({ members });
}

export async function changeRole(req, res) {
  const { communityId, userId } = req.params;

  await changeMemberRole(communityId, req.membership, userId, req.body.role);
  await broadcastMemberUpdate(communityId, userId);
  await syncChannelAccess(communityId, userId, req.body.role);
  await logActivity(communityId, 'role_changed', req.user.id, {
    targetId: userId,
    meta: { role: req.body.role },
  });

  res.status(204).send();
}