import {
  getNotifications,
  getUnreadCount,
  markRead,
  markAllRead,
} from '../services/notification.service.js';

export async function list(req, res) {
  const { before, limit } = req.query;
  const result = await getNotifications(req.user.id, { before, limit });

  res.json(result);
}

export async function unreadCount(req, res) {
  const count = await getUnreadCount(req.user.id);

  res.json({ count });
}

export async function read(req, res) {
  const notification = await markRead(req.user.id, req.params.notificationId);

  res.json({ notification });
}

export async function readAll(req, res) {
  await markAllRead(req.user.id);

  res.status(204).send();
}