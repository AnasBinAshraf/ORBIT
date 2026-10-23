import CommunityMember from '../models/CommunityMember.js';
import { isId, reply } from './helpers.js';
import { sendPresenceSync } from './presence.js';
import { COMMUNITY_ROOM_PREFIX, communityRoom } from './rooms.js';
import { sendVoiceSync } from './voice.handlers.js';

export function registerCommunityHandlers(socket) {
  socket.on('community:join', async (payload, ack) => {
    try {
      const { communityId } = payload ?? {};

      if (!isId(communityId)) {
        return reply(ack, { ok: false, error: 'Community not found' });
      }

      const membership = await CommunityMember.findOne({
        community: communityId,
        user: socket.data.userId,
      }).select('role');

      if (!membership) {
        return reply(ack, { ok: false, error: 'Community not found' });
      }

      const room = communityRoom(communityId);

      for (const current of [...socket.rooms]) {
        if (current.startsWith(COMMUNITY_ROOM_PREFIX) && current !== room) {
          socket.leave(current);
        }
      }

      await socket.join(room);
      reply(ack, { ok: true });
      await sendPresenceSync(socket, communityId);
      await sendVoiceSync(socket, communityId, membership.role);
    } catch (error) {
      console.error('community:join failed:', error.message);
      reply(ack, { ok: false, error: 'Something went wrong' });
    }
  });

  socket.on('community:leave', async (payload, ack) => {
    try {
      const { communityId } = payload ?? {};

      if (isId(communityId)) {
        await socket.leave(communityRoom(communityId));
      }

      reply(ack, { ok: true });
    } catch (error) {
      console.error('community:leave failed:', error.message);
      reply(ack, { ok: false, error: 'Something went wrong' });
    }
  });
}