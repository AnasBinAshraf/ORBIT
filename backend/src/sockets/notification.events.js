import { getIO } from './index.js';
import { userRoom } from './rooms.js';
import {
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

// Called after a channel message is created or edited.
export async function publishMentionNotifications(channel, message) {
  try {
    const { created, removed } = await syncMentionNotifications(channel, message);

    for (const notification of created) {
      emitToUser(notification.recipient, 'notification:new', { notification });
    }

    emitRemovals(removed);
  } catch (error) {
    console.error('Failed to publish mention notifications:', error.message);
  }
}

// Called after a channel message is deleted.
export async function publishMessageRemoval(messageId) {
  try {
    emitRemovals(await removeNotificationsForMessage(messageId));
  } catch (error) {
    console.error('Failed to remove notifications:', error.message);
  }
}