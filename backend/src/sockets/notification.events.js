import { getIO } from './index.js';
import { userRoom } from './rooms.js';
import { publishPush } from './push.events.js';
import CommunityMember from '../models/CommunityMember.js';
import { channelReaderFilter } from '../utils/teamAccess.js';
import { getChannelRecipients } from '../services/unread.service.js';
import {
  createNotifications,
  getStaffIds,
  markHandled,
  removeNotificationsWhere,
  syncMentionNotifications,
  removeNotificationsForMessage,
} from '../services/notification.service.js';

function emitToUser(userId, event, payload) {
  getIO().to(userRoom(userId)).emit(event, payload);
}

function emitRemovals(removals) {
  for (const { recipient, notificationId } of removals) {
    emitToUser(recipient, 'notification:removed', { notificationId });
  }
}

function emitCreated(notifications) {
  for (const notification of notifications) {
    emitToUser(notification.recipient, 'notification:new', { notification });
  }

  publishPush(notifications);
}

export async function notify(entries) {
  try {
    const created = await createNotifications([entries].flat());

    emitCreated(created);
  } catch (error) {
    console.error('Failed to send notification:', error.message);
  }
}

export async function notifyStaff(communityId, entry) {
  try {
    const staffIds = await getStaffIds(communityId);

    await notify(staffIds.map((recipient) => ({ ...entry, recipient })));
  } catch (error) {
    console.error('Failed to notify staff:', error.message);
  }
}

export async function publishHandled(filter) {
  try {
    const updated = await markHandled(filter);

    for (const notification of updated) {
      emitToUser(notification.recipient, 'notification:updated', { notification });
    }
  } catch (error) {
    console.error('Failed to update notifications:', error.message);
  }
}

export async function publishRemoved(filter) {
  try {
    emitRemovals(await removeNotificationsWhere(filter));
  } catch (error) {
    console.error('Failed to remove notifications:', error.message);
  }
}

export async function publishMentionNotifications(channel, message) {
  try {
    const { created, removed } = await syncMentionNotifications(channel, message);

    emitCreated(created);
    emitRemovals(removed);
  } catch (error) {
    console.error('Failed to publish mention notifications:', error.message);
  }
}
export async function publishReplyNotification(channel, message) {
  try {
    const original = message.replyTo;
    const authorId = String(message.author._id);

    if (!original?.authorId || original.authorId === authorId) return;
    if (message.mentions.some((mention) => mention.userId === original.authorId)) return;
    if (message.mentionsAll) return;
    const readers = await channelReaderFilter(channel);
    const canRead = await CommunityMember.exists({ ...readers, user: original.authorId });

    if (!canRead) return;

    await notify({
      recipient: original.authorId,
      actor: authorId,
      type: 'reply',
      message: message._id,
      channel: channel._id,
      community: channel.community,
    });
  } catch (error) {
    console.error('Failed to publish reply notification:', error.message);
  }
}
export async function publishEveryoneNotifications(channel, message) {
  try {
    if (!message.mentionsAll) return;

    const named = new Set(message.mentions.map((mention) => mention.userId));
    const recipients = await getChannelRecipients(channel, String(message.author._id));

    await notify(
      recipients
        .filter((recipient) => !named.has(recipient))
        .map((recipient) => ({
          recipient,
          actor: message.author._id,
          type: 'everyone',
          message: message._id,
          channel: channel._id,
          community: channel.community,
        })),
    );
  } catch (error) {
    console.error('Failed to publish everyone notifications:', error.message);
  }
}
export async function publishMessageRemoval(messageId) {
  try {
    emitRemovals(await removeNotificationsForMessage(messageId));
  } catch (error) {
    console.error('Failed to remove notifications:', error.message);
  }
}


  export async function publishPollNotifications(type, channel, messageId, actorId, question) {
    try {
      const recipients = await getChannelRecipients(channel, actorId);

      await notify(
        recipients.map((recipient) => ({
          recipient,
          actor: actorId,
          type,
          message: messageId,
          channel: channel._id,
          community: channel.community,
          subject: question,
        })),
      );
    } catch (error) {
      console.error('Failed to publish poll notifications:', error.message);
    }
  }

  
export async function publishScheduleNotifications(type, channel, messageId, actorId, title) {
  try {
    const recipients = await getChannelRecipients(channel, actorId);

    await notify(
      recipients.map((recipient) => ({
        recipient,
        actor: actorId,
        type,
        message: messageId,
        channel: channel._id,
        community: channel.community,
        subject: title,
      })),
    );
  } catch (error) {
    console.error('Failed to publish schedule notifications:', error.message);
  }
}