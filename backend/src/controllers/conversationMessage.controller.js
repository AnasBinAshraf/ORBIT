import {
  getConversationMessages,
  createConversationMessage,
  editConversationMessage,
  deleteConversationMessage,
  toggleConversationReaction,
} from '../services/message.service.js';
import { uploadAttachment, deleteAttachments } from '../services/upload.service.js';
import {
  emitConversationMessageNew,
  emitConversationMessageEdit,
  emitConversationMessageDelete,
  emitConversationMessageReaction,
} from '../sockets/message.events.js';
import { emitConversationUpdated } from '../sockets/conversation.events.js';

export async function list(req, res) {
  const { before, limit } = req.query;
  const result = await getConversationMessages(req.conversation._id, { before, limit });

  res.json(result);
}

export async function create(req, res) {
  const message = await createConversationMessage(req.conversation, req.user.id, req.body.content);

  emitConversationMessageNew(message);
  emitConversationUpdated(req.conversation._id);
  res.status(201).json({ message });
}

export async function edit(req, res) {
  const message = await editConversationMessage(
    req.conversation._id,
    req.params.messageId,
    req.user.id,
    req.body.content,
  );

  emitConversationMessageEdit(message);
  res.json({ message });
}

export async function react(req, res) {
  const message = await toggleConversationReaction(
    req.conversation._id,
    req.params.messageId,
    req.user.id,
    req.body.emoji,
  );

  emitConversationMessageReaction(message);
  res.json({ message });
}

export async function remove(req, res) {
  await deleteConversationMessage(req.conversation._id, req.params.messageId, req.user.id);

  emitConversationMessageDelete(req.conversation._id, req.params.messageId);
  res.status(204).send();
}

export async function upload(req, res) {
  const attachment = await uploadAttachment(req.file);

  let message;
  try {
    message = await createConversationMessage(
      req.conversation,
      req.user.id,
      req.body.content ?? '',
      [attachment],
    );
  } catch (error) {
    await deleteAttachments([attachment]);
    throw error;
  }

  emitConversationMessageNew(message);
  emitConversationUpdated(req.conversation._id);
  res.status(201).json({ message });
}