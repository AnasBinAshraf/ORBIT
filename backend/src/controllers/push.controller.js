import { env } from '../config/env.js';
import { saveSubscription, removeSubscription } from '../services/push.service.js';

export function publicKey(req, res) {
  res.json({ publicKey: env.VAPID_PUBLIC_KEY });
}

export async function subscribe(req, res) {
  await saveSubscription(req.user.id, req.body);

  res.status(204).send();
}

export async function unsubscribe(req, res) {
  await removeSubscription(req.user.id, req.body.endpoint);

  res.status(204).send();
}