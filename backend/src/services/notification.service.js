import mongoose from 'mongoose';
import Notification from '../models/Notification.js';
import CommunityMember from '../models/CommunityMember.js';
import ApiError from '../utils/ApiError.js';

const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 50;
const COUNT_LIMIT = 51;
const ACTOR_FIELDS = 'username displayName avatar';

const POPULATE = [
  { path: 'actor', select: ACTOR_FIELDS },
  { path: 'channel', select: 'name' },
  { path: 'community', select: 'name' },
];

function toNotificationResponse(notification) {
  const { actor, channel, community } = notification;

  return {
    _id: notification._id,
    recipient: String(notification.recipient),
    type: notification.type,
    message: notification.message ? String(notification.message) : null,
    conversation: notification.conversation ? String(notification.conversation) : null,
    role: notification.role ?? null,
    reason: notification.reason ?? null,
    subject: notification.subject ?? null,
    project: notification.project ? String(notification.project) : null,
    team: notification.team ? String(notification.team) : null,    
    actor: actor
      ? {
          _id: actor._id,
          username: actor.username,
          displayName: actor.displayName,
          avatar: actor.avatar,
        }
      : null,
    channel: channel ? { _id: channel._id, name: channel.name } : null,
    community: community ? { _id: community._id, name: community.name } : null,
    readAt: notification.readAt,
    handledAt: notification.handledAt,
    createdAt: notification.createdAt,
  };
}

function toRemoval(notification) {
  return {
    recipient: String(notification.recipient),
    notificationId: String(notification._id),
  };
}

export async function createNotifications(entries) {
  if (entries.length === 0) return [];

  const docs = await Notification.insertMany(entries);

  await Notification.populate(docs, POPULATE);

  return docs.map(toNotificationResponse);
}

export async function getStaffIds(communityId) {
  const staff = await CommunityMember.find({
    community: communityId,
    role: { $in: ['owner', 'admin'] },
  }).select('user');

  return staff.map((member) => String(member.user));
}

export async function syncMentionNotifications(channel, message) {
  const wanted = new Set(message.mentions.map((mention) => mention.userId));

  const existing = await Notification.find({
    message: message._id,
    type: 'mention',
  }).select('recipient');

  const alreadyNotified = new Set(existing.map((item) => String(item.recipient)));
  const stale = existing.filter((item) => !wanted.has(String(item.recipient)));
  const newRecipients = [...wanted].filter((id) => !alreadyNotified.has(id));

  if (stale.length > 0) {
    await Notification.deleteMany({ _id: { $in: stale.map((item) => item._id) } });
  }

  const created = await createNotifications(
    newRecipients.map((recipient) => ({
      recipient,
      actor: message.author._id,
      type: 'mention',
      message: message._id,
      channel: channel._id,
      community: channel.community,
    })),
  );

  return { created, removed: stale.map(toRemoval) };
}

export async function removeNotificationsWhere(filter) {
  const found = await Notification.find(filter).select('recipient');

  if (found.length === 0) return [];

  await Notification.deleteMany({ _id: { $in: found.map((item) => item._id) } });

  return found.map(toRemoval);
}

export function removeNotificationsForMessage(messageId) {
  return removeNotificationsWhere({ message: messageId });
}

export async function markHandled(filter) {
  const pending = await Notification.find({ ...filter, handledAt: null }).select('_id');

  if (pending.length === 0) return [];

  const ids = pending.map((item) => item._id);
  const now = new Date();

  await Notification.updateMany(
    { _id: { $in: ids } },
    [{ $set: { handledAt: now, readAt: { $ifNull: ['$readAt', now] } } }],
    { updatePipeline: true },
  );

  const updated = await Notification.find({ _id: { $in: ids } }).populate(POPULATE);

  return updated.map(toNotificationResponse);
}

export async function getNotifications(userId, { before, limit }) {
  const pageSize = Math.min(Math.max(Number(limit) || DEFAULT_LIMIT, 1), MAX_LIMIT);
  const filter = { recipient: userId };

  if (before !== undefined) {
    if (typeof before !== 'string' || !mongoose.isValidObjectId(before)) {
      throw new ApiError(400, 'Invalid cursor');
    }
    filter._id = { $lt: before };
  }

  const found = await Notification.find(filter)
    .sort({ _id: -1 })
    .limit(pageSize + 1)
    .populate(POPULATE);

  return {
    notifications: found.slice(0, pageSize).map(toNotificationResponse),
    hasMore: found.length > pageSize,
  };
}

export async function getUnreadCount(userId) {
  return Notification.countDocuments(
    { recipient: userId, readAt: null },
    { limit: COUNT_LIMIT },
  );
}

export async function markRead(userId, notificationId) {
  if (!mongoose.isValidObjectId(notificationId)) {
    throw new ApiError(404, 'Notification not found');
  }

  const notification = await Notification.findOne({ _id: notificationId, recipient: userId });

  if (!notification) {
    throw new ApiError(404, 'Notification not found');
  }

  if (!notification.readAt) {
    notification.readAt = new Date();
    await notification.save();
  }

  await notification.populate(POPULATE);

  return toNotificationResponse(notification);
}

export async function markAllRead(userId) {
  await Notification.updateMany({ recipient: userId, readAt: null }, { readAt: new Date() });
}