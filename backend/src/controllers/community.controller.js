import {
  createCommunity,
  getUserCommunities,
  joinCommunity,
  leaveCommunity,
  transferOwnership,
  getInviteCode,
  deleteCommunity,
  getCommunityMembers,
  changeMemberRole,
} from '../services/community.service.js';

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

  res.status(201).json({ community });
}

export async function leave(req, res) {
  await leaveCommunity(req.membership);

  res.status(204).send();
}

export async function transferOwner(req, res) {
  await transferOwnership(req.params.communityId, req.membership, req.body.userId);

  res.status(204).send();
}

export async function showInviteCode(req, res) {
  const inviteCode = await getInviteCode(req.params.communityId);

  res.json({ inviteCode });
}

export async function remove(req, res) {
  await deleteCommunity(req.params.communityId);

  res.status(204).send();
}

export async function listMembers(req, res) {
  const members = await getCommunityMembers(req.params.communityId);

  res.json({ members });
}

export async function changeRole(req, res) {
  await changeMemberRole(
    req.params.communityId,
    req.membership,
    req.params.userId,
    req.body.role,
  );

  res.status(204).send();
}