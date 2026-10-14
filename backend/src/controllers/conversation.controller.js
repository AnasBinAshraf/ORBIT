import { findOrCreateConversation, getUserConversations } from '../services/conversation.service.js';

export async function start(req, res) {
  const { conversation, created } = await findOrCreateConversation(req.user.id, req.body.userId);

  res.status(created ? 201 : 200).json({ conversation });
}

export async function list(req, res) {
  const conversations = await getUserConversations(req.user.id);

  res.json({ conversations });
}