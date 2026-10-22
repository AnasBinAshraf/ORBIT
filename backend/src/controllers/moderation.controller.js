import { kickMember, banMember, listBans, unbanMember } from '../services/moderation.service.js';
import { evictMember } from '../sockets/eviction.js';
import { emitTeamsMembersChanged } from '../sockets/team.events.js';
import { notify } from '../sockets/notification.events.js';
import { logActivity } from '../utils/logActivity.js';

export async function kick(req, res) {
  const { communityId, userId } = req.params;

  const teamIds = await kickMember(communityId, req.membership, userId);
  await evictMember(communityId, userId);
  await emitTeamsMembersChanged(communityId, teamIds);
  await logActivity(communityId, 'member_kicked', req.user.id, { targetId: userId });
  await notify({
    recipient: userId,
    actor: req.user.id,
    type: 'kicked',
    community: communityId,
  });

  res.status(204).send();
}

export async function ban(req, res) {
  const { communityId } = req.params;
  const { userId, reason } = req.body;

  const teamIds = await banMember(communityId, req.membership, userId, reason);
  await evictMember(communityId, userId);
  await emitTeamsMembersChanged(communityId, teamIds);
  await logActivity(communityId, 'member_banned', req.user.id, {
    targetId: userId,
    ...(reason && { meta: { reason } }),
  });
  await notify({
    recipient: userId,
    actor: req.user.id,
    type: 'banned',
    community: communityId,
    reason: reason || null,
  });

  res.status(204).send();
}

export async function showBans(req, res) {
  const bans = await listBans(req.params.communityId);

  res.json({ bans });
}

export async function unban(req, res) {
  const { communityId, userId } = req.params;

  await unbanMember(communityId, userId);
  await logActivity(communityId, 'member_unbanned', req.user.id, { targetId: userId });
  await notify({
    recipient: userId,
    actor: req.user.id,
    type: 'unbanned',
    community: communityId,
  });

  res.status(204).send();
}