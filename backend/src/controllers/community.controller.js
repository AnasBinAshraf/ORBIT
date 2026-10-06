import { createCommunity, getUserCommunities } from '../services/community.service.js';

export async function create(req, res) {
  const community = await createCommunity(req.body, req.user.id);

  res.status(201).json({ community });
}

export async function list(req, res) {
  const communities = await getUserCommunities(req.user.id);

  res.json({ communities });
}