import Channel from '../models/Channel.js';
import { getIO } from './index.js';
import { channelRoom, communityRoom, userRoom } from './rooms.js';
import { syncVoiceAccess } from './voice.events.js';
import { readableFilter } from '../utils/channelAccess.js';
import { getUserTeamIds } from '../utils/teamAccess.js';

export async function syncChannelAccess(communityId, userId, role) {
  try {
    const io = getIO();
    const teamIds = await getUserTeamIds(communityId, userId);
    const readable = readableFilter(role, teamIds);

    if (Object.keys(readable).length > 0) {
      const revoked = await Channel.find({
        community: communityId,
        $nor: [readable],
      }).select('_id');

      if (revoked.length > 0) {
        io.in(userRoom(userId)).socketsLeave(revoked.map((channel) => channelRoom(channel._id)));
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

export function emitChannelUpdated(channel) {
  try {
    getIO().to(communityRoom(channel.community)).emit('channel:updated', {
      communityId: String(channel.community),
      channelId: String(channel._id),
      announcementOnly: channel.announcementOnly,
    });
  } catch (error) {
    console.error('Failed to emit channel:updated:', error.message);
  }
}