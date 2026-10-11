import {
  getMessages,
  createMessage,
  editMessage,
  deleteMessage,
} from '../services/message.service.js';
import {
  emitMessageNew,
  emitMessageEdit,
  emitMessageDelete,
} from '../sockets/message.events.js';

export async function list(req, res) {
  const { before, limit } = req.query;
  const result = await getMessages(req.channel._id, { before, limit });

  res.json(result);
}

export async function create(req, res) {
  const message = await createMessage(req.channel, req.user.id, req.body.content);

  emitMessageNew(message);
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
  res.json({ message });
}

export async function remove(req, res) {
  await deleteMessage(req.channel._id, req.params.messageId, req.membership);

  emitMessageDelete(req.channel._id, req.params.messageId);
  res.status(204).send();
}