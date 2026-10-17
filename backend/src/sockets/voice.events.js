import { getIO } from './index.js';
import { communityRoom, voiceRoom } from './rooms.js';
import { dropChannel } from './voice.state.js';

export function closeVoiceChannel(channelId) {
  const id = String(channelId);
  const communityId = dropChannel(id);

  if (!communityId) return;

  try {
    const io = getIO();
    const room = voiceRoom(id);

    io.to(room).emit('voice:closed', { channelId: id });
    io.in(room).socketsLeave(room);
    io.to(communityRoom(communityId)).emit('voice:participants', {
      communityId,
      channelId: id,
      participants: [],
    });
  } catch (error) {
    console.error('Failed to close voice channel:', error.message);
  }
}