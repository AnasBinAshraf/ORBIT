import {
  previewCommunity,
  listJoinRequests,
  approveRequest,
  rejectRequest,
  updateJoinMode,
} from '../services/joinRequest.service.js';
import { announceMemberJoined } from '../sockets/admission.js';
import { emitJoinRequestResolved } from '../sockets/joinRequest.events.js';
import { notify, publishHandled } from '../sockets/notification.events.js';
import { emitCommunityAdded } from '../sockets/user.events.js';

export async function preview(req, res) {
  const result = await previewCommunity(req.body.code, req.user.id);

  res.json(result);
}

export async function listRequests(req, res) {
  const requests = await listJoinRequests(req.params.communityId);

  res.json({ requests });
}

export async function approve(req, res) {
  const { communityId, userId } = req.params;

  const community = await approveRequest(communityId, userId);

  emitCommunityAdded(userId, community);
  await announceMemberJoined(communityId, userId);
  await emitJoinRequestResolved(communityId, userId);
  await publishHandled({ type: 'join_request', community: communityId, actor: userId });
  await notify({
    recipient: userId,
    actor: req.user.id,
    type: 'join_approved',
    community: communityId,
  });

  res.status(204).send();
}

export async function reject(req, res) {
  const { communityId, userId } = req.params;

  await rejectRequest(communityId, userId);
  await emitJoinRequestResolved(communityId, userId);
  await publishHandled({ type: 'join_request', community: communityId, actor: userId });
  await notify({
    recipient: userId,
    actor: req.user.id,
    type: 'join_rejected',
    community: communityId,
  });

  res.status(204).send();
}

export async function setJoinMode(req, res) {
  const joinMode = await updateJoinMode(req.params.communityId, req.body.joinMode);

  res.json({ joinMode });
}