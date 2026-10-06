import { getChannels, createChannel, deleteChannel } from '../services/channel.service.js';

export async function list(req, res) {
  const channels = await getChannels(req.params.communityId);

  res.json({ channels });
}

export async function create(req, res) {
  const channel = await createChannel(req.params.communityId, req.body, req.user.id);

  res.status(201).json({ channel });
}

export async function remove(req, res) {
  await deleteChannel(req.params.communityId, req.params.channelId);

  res.status(204).send();
}