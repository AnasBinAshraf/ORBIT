import Channel from '../models/Channel.js';
import CommunityMember from '../models/CommunityMember.js';
import { CHANNEL_ROOM_PREFIX, channelRoom } from './rooms.js';

const OBJECT_ID = /^[a-f\d]{24}$/i;

function isId(value) {
  return typeof value === 'string' && OBJECT_ID.test(value);
}

function reply(ack, response) {
  if (typeof ack === 'function') ack(response);
}

export function registerChannelHandlers(socket) {
  socket.on('channel:join', async (payload, ack) => {
    try {
      const { communityId, channelId } = payload ?? {};

      if (!isId(communityId) || !isId(channelId)) {
        return reply(ack, { ok: false, error: 'Channel not found' });
      }

      const [membership, channel] = await Promise.all([
        CommunityMember.exists({ community: communityId, user: socket.data.userId }),
        Channel.exists({ _id: channelId, community: communityId }),
      ]);

      if (!membership || !channel) {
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