import Message from '../models/Message.js';
import { sendPushToUser } from '../services/push.service.js';
import { isUserOnline } from './presence.js';

const PUSH_TYPES = new Set([
  'mention',
  'reply',
  'everyone',
  'dm_request',
  'join_request',
  'join_approved',
  'join_rejected',
  'role_changed',
]);

const PREVIEW_LENGTH = 100;

function previewOf(message) {
  if (!message || message.deletedAt) return '';

  const text = (message.content ?? '').replace(/\s+/g, ' ').trim();

  if (text) {
    const characters = [...text];

    return characters.length > PREVIEW_LENGTH
      ? `${characters.slice(0, PREVIEW_LENGTH - 1).join('')}…`
      : text;
  }

  const kind = message.attachments?.[0]?.kind;

  if (kind === 'audio') return 'Sent a voice note';
  if (kind) return 'Sent an attachment';

  return '';
}

function headlineOf(notification) {
  const actor = notification.actor?.displayName ?? 'Someone';
  const channel = notification.channel ? `#${notification.channel.name}` : 'a channel';
  const community = notification.community?.name ?? 'a community';

  switch (notification.type) {
    case 'mention':
      return `${actor} mentioned you in ${channel}`;
    case 'reply':
      return `${actor} replied to you in ${channel}`;
    case 'everyone':
      return `${actor} mentioned everyone in ${channel}`;
    case 'dm_request':
      return `${actor} sent you a message request`;
    case 'join_request':
      return `${actor} wants to join ${community}`;
    case 'join_approved':
      return `Your request to join ${community} was approved`;
    case 'join_rejected':
      return `Your request to join ${community} was declined`;
    case 'role_changed':
      return `Your role in ${community} is now ${notification.role ?? 'member'}`;
    default:
      return 'New notification';
  }
}

function urlOf(notification) {
  const { community, channel, conversation, message, type } = notification;
  const communityUrl = community ? `/communities/${community._id}` : '/notifications';
  const channelUrl = community && channel ? `${communityUrl}/channels/${channel._id}` : null;

  switch (type) {
    case 'mention':
      return channelUrl ?? '/notifications';
    case 'reply':
    case 'everyone':
      return channelUrl ? `${channelUrl}${message ? `?message=${message}` : ''}` : '/notifications';
    case 'dm_request':
      return conversation ? `/dms/${conversation}` : '/notifications';
    case 'join_request':
    case 'join_approved':
    case 'role_changed':
      return communityUrl;
    default:
      return '/notifications';
  }
}

function buildPayload(notification, message) {
  return {
    title: headlineOf(notification),
    body: previewOf(message),
    url: urlOf(notification),
    tag: `notification-${notification._id}`,
  };
}

export async function publishPush(notifications) {
  try {
    const eligible = notifications.filter(
      (notification) => PUSH_TYPES.has(notification.type) && !isUserOnline(notification.recipient),
    );

    if (eligible.length === 0) return;

    const messageIds = [...new Set(eligible.map((item) => item.message).filter(Boolean))];
    const messages =
      messageIds.length > 0
        ? await Message.find({ _id: { $in: messageIds } }).select('content attachments deletedAt')
        : [];
    const byId = new Map(messages.map((message) => [String(message._id), message]));

    await Promise.all(
      eligible.map((notification) =>
        sendPushToUser(notification.recipient, buildPayload(notification, byId.get(notification.message))),
      ),
    );
  } catch (error) {
    console.error('Failed to publish push notifications:', error.message);
  }
}