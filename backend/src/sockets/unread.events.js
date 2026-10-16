import { getIO } from './index.js';
import { userRoom } from './rooms.js';
import { getChannelRecipients } from '../services/unread.service.js';

// Tells every other member a channel has new activity, so their badges can tick up.
export async function emitChannelActivity(channel, authorId) {
  try {
    const recipients = await getChannelRecipients(channel, authorId);
    const io = getIO();
    const payload = {
      communityId: String(channel.community),
      channelId: String(channel._id),
    };

    for (const userId of recipients) {
      io.to(userRoom(userId)).emit('channel:activity', payload);
    }
  } catch (error) {
    console.error('Failed to emit channel:activity:', error.message);
  }
}