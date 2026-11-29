import {
  getMessages,
  createMessage,
  editMessage,
  deleteMessage,
  bulkDeleteMessages,
  hideChannelMessages,
  toggleReaction,
} from '../services/message.service.js';
import {
  emitMessageNew,
  emitMessageEdit,
  emitMessageDelete,
  emitMessageTombstone,
  emitMessageReaction,
} from '../sockets/message.events.js';
import { uploadAttachment, uploadVoiceNote, deleteAttachments } from '../services/upload.service.js';
import { emitChannelActivity } from '../sockets/unread.events.js';
import { attachPolls } from '../services/poll.service.js';
import { attachSchedules } from '../services/schedule.service.js';
import { getSeenList } from '../services/seen.service.js';
import {
  publishMentionNotifications,
  publishReplyNotification,
  publishEveryoneNotifications,
  publishMessageRemoval,
} from '../sockets/notification.events.js';

export async function list(req, res) {
  const { before, after, around, limit } = req.query;
  const result = await getMessages(req.channel._id, req.user.id, { before, after, around, limit });

    const withPolls = await attachPolls(result.messages, req.user.id);
    const messages = await attachSchedules(withPolls, req.user.id);

  res.json({ ...result, messages });
}

export async function create(req, res) {
  const message = await createMessage(req.channel, req.user.id, req.body.content, [], req.body.replyTo)

  emitMessageNew(message);
  emitChannelActivity(req.channel, req.user.id);
  publishMentionNotifications(req.channel, message);
  publishReplyNotification(req.channel, message);
  publishEveryoneNotifications(req.channel, message);
  res.status(201).json({ message });
}

export async function edit(req, res) {
  const message = await editMessage(
    req.channel._id,
    req.params.messageId,
    req.user.id,
    req.body.content,
  );

  emitMessageEdit(message);
  publishMentionNotifications(req.channel, message);
  res.json({ message });
}

export async function react(req, res) {
  const message = await toggleReaction(
    req.channel._id,
    req.params.messageId,
    req.user.id,
    req.body.emoji,
  );

  emitMessageReaction(message);
  res.json({ message });
}

export async function remove(req, res) {
  const tombstone = await deleteMessage(
    req.channel._id,
    req.params.messageId,
    req.membership,
    req.teamRole,
  );

  if (tombstone) emitMessageTombstone(tombstone);
  else emitMessageDelete(req.channel._id, req.params.messageId);

  publishMessageRemoval(req.params.messageId);

  if (tombstone) return res.json({ message: tombstone });
  res.status(204).send();
}

export async function upload(req, res) {
  const attachment = await uploadAttachment(req.file);

  let message;
  try {
    message = await createMessage(req.channel, req.user.id, req.body.content ?? '', [attachment], req.body.replyTo)
  } catch (error) {
    // Don't leave an orphaned file behind if the message could not be saved.
    await deleteAttachments([attachment]);
    throw error;
  }

  emitMessageNew(message);
  emitChannelActivity(req.channel, req.user.id);
  publishMentionNotifications(req.channel, message);
  publishReplyNotification(req.channel, message);
  publishEveryoneNotifications(req.channel, message);
  res.status(201).json({ message });
}
export async function voice(req, res) {
  const attachment = await uploadVoiceNote(req.file, Number(req.body.duration), req.body.waveform);

  let message;
  try {
    message = await createMessage(req.channel, req.user.id, '', [attachment], req.body.replyTo);
  } catch (error) {
    await deleteAttachments([attachment]);
    throw error;
  }

  emitMessageNew(message);
  emitChannelActivity(req.channel, req.user.id);
  publishMentionNotifications(req.channel, message);
  publishReplyNotification(req.channel, message);
  publishEveryoneNotifications(req.channel, message);
  res.status(201).json({ message });
}
export async function bulkRemove(req, res) {
  const { tombstones, removed, skipped } = await bulkDeleteMessages(
    req.channel._id,
    req.body.messageIds,
    req.membership,
    req.teamRole,
  );

  tombstones.forEach((message) => emitMessageTombstone(message));
  removed.forEach((id) => emitMessageDelete(req.channel._id, id));
  [...tombstones.map((message) => message._id), ...removed].forEach((id) =>
    publishMessageRemoval(id),
  );

  res.json({ deleted: tombstones, removed, skipped });
}


export async function hide(req, res) {
  const hidden = await hideChannelMessages(req.channel._id, req.body.messageIds, req.user.id);

  res.json({ hidden });
}

export async function seen(req, res) {
  const result = await getSeenList(req.channel, req.user.id, req.params.messageId);

  res.json(result);
}