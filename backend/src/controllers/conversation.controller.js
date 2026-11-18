import {
  findOrCreateConversation,
  getUserConversations,
  markConversationRead,
  getConversationView,
  acceptConversation,
  declineConversation,
} from '../services/conversation.service.js';
import {
  emitConversationUpdated,
  emitConversationRequest,
  emitConversationDeclined,
  emitConversationRead,
} from '../sockets/conversation.events.js';
import { notify, publishHandled, publishRemoved } from '../sockets/notification.events.js';
import { hasBlocked } from '../utils/blocks.js';

export async function start(req, res) {
  const { conversation, created } = await findOrCreateConversation(req.user.id, req.body.userId);

  if (created && conversation.status === 'pending') {
    const silenced = await hasBlocked(conversation.user.userId, req.user.id);

    if (!silenced) {
      emitConversationRequest(conversation._id, conversation.user.userId);
      await notify({
        recipient: conversation.user.userId,
        actor: req.user.id,
        type: 'dm_request',
        conversation: conversation._id,
      });
    }
  }

  res.status(created ? 201 : 200).json({ conversation });
}

export async function list(req, res) {
  const conversations = await getUserConversations(req.user.id);

  res.json({ conversations });
}

export async function markRead(req, res) {
  const receipt = await markConversationRead(req.conversation, req.user.id);

  if (receipt) emitConversationRead(req.conversation, req.user.id, receipt);

  res.status(204).send();
}

export async function accept(req, res) {
  await acceptConversation(req.conversation, req.user.id);

  emitConversationUpdated(req.conversation._id);
  await publishHandled({ type: 'dm_request', conversation: req.conversation._id });

  const conversation = await getConversationView(req.conversation._id, req.user.id);

  res.json({ conversation });
}

export async function decline(req, res) {
  const requesterId = req.conversation.requestedBy;

  await declineConversation(req.conversation, req.user.id);

  emitConversationDeclined([req.user.id, requesterId], req.conversation._id);
  await publishRemoved({ type: 'dm_request', conversation: req.conversation._id });

  res.status(204).send();
}