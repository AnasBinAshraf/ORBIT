import { getChannels, createChannel, deleteChannel } from '../services/channel.service.js';
import { logActivity } from '../utils/logActivity.js';

export async function list(req, res) {
  const channels = await getChannels(req.params.communityId);

  res.json({ channels });
}

export async function create(req, res) {
  const { communityId } = req.params;
  const channel = await createChannel(communityId, req.body, req.user.id);

  await logActivity(communityId, 'channel_created', req.user.id, {
    meta: { channelName: channel.name },
  });

  res.status(201).json({ channel });
}

export async function remove(req, res) {
  const { communityId, channelId } = req.params;
  const channel = await deleteChannel(communityId, channelId);

  await logActivity(communityId, 'channel_deleted', req.user.id, {
    meta: { channelName: channel.name },
  });

  res.status(204).send();
}