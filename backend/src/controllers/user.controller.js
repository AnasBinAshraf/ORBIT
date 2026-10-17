import {
  getPublicProfile,
  updateProfile,
  updateAvatar,
  removeAvatar,
  changePassword,
} from '../services/user.service.js';

export async function getProfile(req, res) {
  const user = await getPublicProfile(req.params.userId);

  res.json({ user });
}

export async function updateMe(req, res) {
  const user = await updateProfile(req.user.id, req.body);

  res.json({ user });
}

export async function setAvatar(req, res) {
  const user = await updateAvatar(req.user.id, req.file);

  res.json({ user });
}

export async function clearAvatar(req, res) {
  const user = await removeAvatar(req.user.id);

  res.json({ user });
}

export async function changeMyPassword(req, res) {
  await changePassword(req.user.id, req.body);

  res.status(204).send();
}