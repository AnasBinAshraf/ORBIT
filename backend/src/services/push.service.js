import * as webpush from 'web-push';
import { env } from '../config/env.js';
import PushSubscription from '../models/PushSubscription.js';

const GONE_STATUS_CODES = [404, 410];
const PUSH_TTL_SECONDS = 60 * 60 * 24;

webpush.setVapidDetails(env.VAPID_SUBJECT, env.VAPID_PUBLIC_KEY, env.VAPID_PRIVATE_KEY);

export async function saveSubscription(userId, { endpoint, keys }) {
  await PushSubscription.findOneAndUpdate(
    { endpoint },
    { user: userId, keys: { p256dh: keys.p256dh, auth: keys.auth } },
    { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true },
  );
}

export async function removeSubscription(userId, endpoint) {
  await PushSubscription.deleteOne({ user: userId, endpoint });
}

export async function sendPushToUser(userId, payload) {
  const subscriptions = await PushSubscription.find({ user: userId });

  if (subscriptions.length === 0) return;

  const body = JSON.stringify(payload);

  await Promise.all(
    subscriptions.map(async (subscription) => {
      try {
        await webpush.sendNotification(
          {
            endpoint: subscription.endpoint,
            keys: { p256dh: subscription.keys.p256dh, auth: subscription.keys.auth },
          },
          body,
          { TTL: PUSH_TTL_SECONDS },
        );
      } catch (error) {
        if (GONE_STATUS_CODES.includes(error.statusCode)) {
          await PushSubscription.deleteOne({ _id: subscription._id });
          return;
        }

        console.error('Failed to deliver push:', error.statusCode ?? error.message);
      }
    }),
  );
}
