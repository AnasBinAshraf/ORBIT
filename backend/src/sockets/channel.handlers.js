import Channel from '../models/Channel.js';
import CommunityMember from '../models/CommunityMember.js';
import { canAccessChannel } from '../utils/channelAccess.js';
import { getUserTeamIds } from '../utils/teamAccess.js';
import { isId, reply } from './helpers.js';
import { CHANNEL_ROOM_PREFIX, channelRoom } from './rooms.js';

export function registerChannelHandlers(socket) {
  socket.on('channel:join', async (payload, ack) => {
    try {
      const { communityId, channelId } = payload ?? {};

      if (!isId(communityId) || !isId(channelId)) {
        return reply(ack, { ok: false, error: 'Channel not found' });
      }

      const [membership, channel] = await Promise.all([
        CommunityMember.findOne({ community: communityId, user: socket.data.userId }).select('role'),
        Channel.findOne({
          _id: channelId,
          community: communityId,
          type: { $ne: 'voice' },
        }).select('minRole team'),
      ]);

      const teamIds = channel?.team
        ? await getUserTeamIds(communityId, socket.data.userId)
        : undefined;

      if (!membership || !channel || !canAccessChannel(membership.role, channel, teamIds)) {
        return reply(ack, { ok: false, error: 'Channel not found' });
      }

      const room = channelRoom(channelId);

      for (const current of [...socket.rooms]) {
        if (current.startsWith(CHANNEL_ROOM_PREFIX) && current !== room) {
          socket.leave(current);
        }
      }

      await socket.join(room);
      reply(ack, { ok: true });
    } catch (error) {
      console.error('channel:join failed:', error.message);
      reply(ack, { ok: false, error: 'Something went wrong' });
    }
  });

  socket.on('channel:leave', async (payload, ack) => {
    try {
      const { channelId } = payload ?? {};

      if (isId(channelId)) {
        await socket.leave(channelRoom(channelId));
      }

      reply(ack, { ok: true });
    } catch (error) {
      console.error('channel:leave failed:', error.message);
      reply(ack, { ok: false, error: 'Something went wrong' });
    }
  });
}