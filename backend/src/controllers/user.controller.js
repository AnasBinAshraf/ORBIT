import {
  getPublicProfile,
  updateProfile,
  updateAvatar,
  removeAvatar,
  changePassword,
} from '../services/user.service.js';
import { emitUserUpdated } from '../sockets/user.events.js';

export async function getProfile(req, res) {
  const user = await getPublicProfile(req.params.userId);

  res.json({ user });
}

export async function updateMe(req, res) {
  const user = await updateProfile(req.user.id, req.body);

  emitUserUpdated(user);
  res.json({ user });
}

export async function setAvatar(req, res) {
  const user = await updateAvatar(req.user.id, req.file);

  emitUserUpdated(user);
  res.json({ user });
}

export async function clearAvatar(req, res) {
  const user = await removeAvatar(req.user.id);

  emitUserUpdated(user);
  res.json({ user });
}

export async function changeMyPassword(req, res) {
  const token = await changePassword(req.user.id, req.body);

  res.json({ token });
}