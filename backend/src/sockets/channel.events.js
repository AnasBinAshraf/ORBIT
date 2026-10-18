import Channel from '../models/Channel.js';
import { getIO } from './index.js';
import { channelRoom, userRoom } from './rooms.js';
import { syncVoiceAccess } from './voice.events.js';
import { hiddenMinRoles } from '../utils/channelAccess.js';

export async function syncChannelAccess(communityId, userId, role) {
  try {
    const io = getIO();
    const hidden = hiddenMinRoles(role);

    if (hidden.length > 0) {
      const channels = await Channel.find({
        community: communityId,
        minRole: { $in: hidden },
      }).select('_id');

      if (channels.length > 0) {
        io.in(userRoom(userId)).socketsLeave(channels.map((channel) => channelRoom(channel._id)));
      }
    }

    await syncVoiceAccess(communityId, userId, role);

    io.to(userRoom(userId)).emit('channel:access-changed', {
      communityId: String(communityId),
    });
  } catch (error) {
    console.error('Failed to sync channel access:', error.message);
  }
}