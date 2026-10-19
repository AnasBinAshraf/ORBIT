import {
  getCommunityProfile,
  updateCommunityDetails,
  updateCommunityIcon,
  removeCommunityIcon,
} from '../services/communityProfile.service.js';
import { emitCommunityUpdated } from '../sockets/communityProfile.events.js';

export async function showProfile(req, res) {
  const profile = await getCommunityProfile(req.params.communityId);

  res.json(profile);
}

export async function updateDetails(req, res) {
  const community = await updateCommunityDetails(req.params.communityId, req.body);

  await emitCommunityUpdated(community);
  res.json({ community });
}

export async function setIcon(req, res) {
  const community = await updateCommunityIcon(req.params.communityId, req.file);

  await emitCommunityUpdated(community);
  res.json({ community });
}

export async function clearIcon(req, res) {
  const community = await removeCommunityIcon(req.params.communityId);

  await emitCommunityUpdated(community);
  res.json({ community });
}