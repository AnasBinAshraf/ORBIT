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

  res.status(201).json({ community });
}

export async function leave(req, res) {
  const { communityId } = req.params;
  const userId = req.user.id;

  await leaveCommunity(req.membership);

  emitMemberLeft(communityId, userId);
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

  res.status(204).send();
}

export async function showInviteCode(req, res) {
  const inviteCode = await getInviteCode(req.params.communityId);

  res.json({ inviteCode });
}

export async function remove(req, res) {
  const { communityId } = req.params;
  const channels = await getChannels(communityId);

  await deleteCommunity(communityId);

  emitCommunityDeleted(
    communityId,
    channels.map((channel) => channel._id),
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

  res.status(204).send();
}