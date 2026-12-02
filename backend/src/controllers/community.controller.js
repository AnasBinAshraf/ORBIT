import {
  createCommunity,
  getUserCommunities,
  joinCommunity,
  joinPublicCommunity,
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
  emitMemberUpdated,
  emitCommunityDeleted,
} from '../sockets/member.events.js';
import CommunityMember from '../models/CommunityMember.js';
import { emitCommunityAdded, emitCommunityRemoved } from '../sockets/user.events.js';
import { evictMember } from '../sockets/eviction.js';
import { announceMemberJoined } from '../sockets/admission.js';
import { emitJoinRequestNew } from '../sockets/joinRequest.events.js';
import { notify, notifyStaff, publishRemoved } from '../sockets/notification.events.js';
import { logActivity } from '../utils/logActivity.js';
import { syncChannelAccess } from '../sockets/channel.events.js';
import { emitTeamsMembersChanged } from '../sockets/team.events.js';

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

async function finishJoin(req, res, result) {
  if (result.status === 'pending') {
    if (result.request) {
      await emitJoinRequestNew(result.community._id, result.request);
      await notifyStaff(result.community._id, {
        actor: req.user.id,
        type: 'join_request',
        community: result.community._id,
      });
    }

    return res.status(202).json({ status: 'pending', community: result.community });
  }

  await announceMemberJoined(result.community._id, req.user.id);

  res.status(201).json({ community: result.community });
}

export async function join(req, res) {
  const result = await joinCommunity(req.body.code, req.user.id);

  await finishJoin(req, res, result);
}

export async function joinPublic(req, res) {
  const result = await joinPublicCommunity(req.params.communityId, req.user.id);

  await finishJoin(req, res, result);
}

export async function leave(req, res) {
  const { communityId } = req.params;
  const userId = req.user.id;

  const teamIds = await leaveCommunity(req.membership);
  await evictMember(communityId, userId);
  await emitTeamsMembersChanged(communityId, teamIds);
  await logActivity(communityId, 'member_left', userId);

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
  await notify({
    recipient: req.body.userId,
    actor: req.user.id,
    type: 'ownership_transferred',
    community: communityId,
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
  await publishRemoved({ community: communityId });

  res.status(204).send();
}

export async function listMembers(req, res) {
  const members = await getCommunityMembers(req.params.communityId);

  res.json({ members });
}

export async function changeRole(req, res) {
  const { communityId, userId } = req.params;

  const demotedTeamIds = await changeMemberRole(communityId, req.membership, userId, req.body.role);
  await emitTeamsMembersChanged(communityId, demotedTeamIds);
  await broadcastMemberUpdate(communityId, userId);
  await syncChannelAccess(communityId, userId, req.body.role);
  await logActivity(communityId, 'role_changed', req.user.id, {
    targetId: userId,
    meta: { role: req.body.role },
  });
  await notify({
    recipient: userId,
    actor: req.user.id,
    type: 'role_changed',
    community: communityId,
    role: req.body.role,
  });

  res.status(204).send();
}