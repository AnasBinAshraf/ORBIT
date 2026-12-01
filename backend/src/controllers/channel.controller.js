import { createChannel, updateChannel, deleteChannel } from '../services/channel.service.js';
import { getChannelsWithUnread, markChannelRead } from '../services/unread.service.js';
import { logActivity } from '../utils/logActivity.js';
import { closeVoiceChannel } from '../sockets/voice.events.js';
import { emitChannelSeen } from '../sockets/unread.events.js';
import { emitChannelUpdated } from '../sockets/channel.events.js';

export async function list(req, res) {
  const channels = await getChannelsWithUnread(req.params.communityId, req.membership);

  res.json({ channels });
}

export async function create(req, res) {
  const { communityId } = req.params;
  const channel = await createChannel(communityId, req.body, req.user.id);

  await logActivity(communityId, 'channel_created', req.user.id, {
    meta: { channelName: channel.name, minRole: channel.minRole },
  });

  res.status(201).json({ channel });
}

export async function update(req, res) {
  const { communityId, channelId } = req.params;
  const channel = await updateChannel(communityId, channelId, req.body);

  emitChannelUpdated(channel);

  res.json({ channel });
}

export async function remove(req, res) {
  const { communityId, channelId } = req.params;
  const channel = await deleteChannel(communityId, channelId);

  closeVoiceChannel(channel._id);

  await logActivity(communityId, 'channel_deleted', req.user.id, {
    meta: { channelName: channel.name, minRole: channel.minRole },
  });

  res.status(204).send();
}

export async function markRead(req, res) {
  const receipt = await markChannelRead(req.channel, req.membership, {
    seen: req.body?.seen === true,
  });

  if (receipt) emitChannelSeen(req.channel, req.user.id, receipt);

  res.status(204).send();
}