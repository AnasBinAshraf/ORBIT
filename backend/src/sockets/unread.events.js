import User from '../models/User.js';
import { getIO } from './index.js';
import { userRoom } from './rooms.js';
import { getChannelRecipients } from '../services/unread.service.js';
import { getSeenAudience, toSeenUser } from '../services/seen.service.js';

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

// Tells the authors of the messages a reader just passed that this person has seen them.
export async function emitChannelSeen(channel, readerId, receipt) {
  try {
    const [audience, reader] = await Promise.all([
      getSeenAudience(channel, readerId, receipt.previousId, receipt.messageId),
      User.findById(readerId).select('username displayName avatar').lean(),
    ]);

    if (!reader || audience.length === 0) return;

    const io = getIO();
    const payload = {
      communityId: String(channel.community),
      channelId: String(channel._id),
      messageId: String(receipt.messageId),
      user: toSeenUser(reader),
    };

    for (const userId of audience) {
      io.to(userRoom(userId)).emit('channel:seen', payload);
    }
  } catch (error) {
    console.error('Failed to emit channel:seen:', error.message);
  }
}