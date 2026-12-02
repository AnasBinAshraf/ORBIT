import {
  getConversationMessages,
  getConversationMessage,
  createConversationMessage,
  editConversationMessage,
  deleteConversationMessage,
  bulkDeleteConversationMessages,
  hideConversationMessages,
  toggleConversationReaction,
} from '../services/message.service.js';
import { uploadAttachment, uploadVoiceNote, deleteAttachments } from '../services/upload.service.js';
import {
  emitConversationMessageNew,
  emitConversationMessageEdit,
  emitConversationMessageDelete,
  emitConversationMessageTombstone,
  emitConversationMessageReaction,
} from '../sockets/message.events.js';
import { emitConversationUpdated } from '../sockets/conversation.events.js';
import { publishDirectMessagePush } from '../sockets/push.events.js';
import { hasBlocked, otherParticipant } from '../utils/blocks.js';

export async function list(req, res) {
const { before, after, around, limit } = req.query;
    const result = await getConversationMessages(req.conversation._id, req.user.id, {
    before,
    after,
    around,
    limit,
  });
  res.json(result);
}

export async function create(req, res) {
  const message = await createConversationMessage(req.conversation, req.user.id, req.body.content, [], req.body.replyTo)

  emitConversationMessageNew(message);
  publishDirectMessagePush(req.conversation, message);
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
  const other = otherParticipant(req.conversation, req.user.id);

  if (other && (await hasBlocked(other, req.user.id))) {
    const current = await getConversationMessage(req.conversation._id, req.params.messageId);
    return res.json({ message: current });
  }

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
  const tombstone = await deleteConversationMessage(
    req.conversation._id,
    req.params.messageId,
    req.user.id,
  );

  emitConversationMessageTombstone(tombstone);
  res.json({ message: tombstone });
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
      req.body.replyTo,
    );
  } catch (error) {
    await deleteAttachments([attachment]);
    throw error;
  }

  emitConversationMessageNew(message);
  publishDirectMessagePush(req.conversation, message);
  emitConversationUpdated(req.conversation._id);
  res.status(201).json({ message });
}
export async function voice(req, res) {
  const attachment = await uploadVoiceNote(req.file, Number(req.body.duration), req.body.waveform);

  let message;
  try {
    message = await createConversationMessage(
      req.conversation,
      req.user.id,
      '',
      [attachment],
      req.body.replyTo,
    );
  } catch (error) {
    await deleteAttachments([attachment]);
    throw error;
  }

  emitConversationMessageNew(message);
  publishDirectMessagePush(req.conversation, message);
  emitConversationUpdated(req.conversation._id);
  res.status(201).json({ message });
}
export async function bulkRemove(req, res) {
  const { tombstones, removed, skipped } = await bulkDeleteConversationMessages(
    req.conversation._id,
    req.body.messageIds,
    req.user.id,
  );

  tombstones.forEach((message) => emitConversationMessageTombstone(message));

  res.json({ deleted: tombstones, removed, skipped });
}

export async function hide(req, res) {
  const hidden = await hideConversationMessages(
    req.conversation,
    req.body.messageIds,
    req.user.id,
  );

  res.json({ hidden });
}