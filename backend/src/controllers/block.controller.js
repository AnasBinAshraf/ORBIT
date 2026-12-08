import { blockUser, unblockUser, listBlockedUsers } from '../services/block.service.js';
import { emitBlockChange } from '../sockets/block.events.js';
import { endRingBetween } from '../sockets/call.events.js';

export async function block(req, res) {
  const conversationId = await blockUser(req.user.id, req.params.userId);

  emitBlockChange(req.user.id, conversationId, true);
  endRingBetween(req.user.id, req.params.userId.toLowerCase());
  res.status(204).send();
}

export async function unblock(req, res) {
  const conversationId = await unblockUser(req.user.id, req.params.userId);

  emitBlockChange(req.user.id, conversationId, false);
  res.status(204).send();
}

export async function listBlocked(req, res) {
  const users = await listBlockedUsers(req.user.id);

  res.json({ users });
}