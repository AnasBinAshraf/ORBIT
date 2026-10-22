import Channel from '../models/Channel.js';
import { getIO } from './index.js';
import { channelRoom, userRoom } from './rooms.js';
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