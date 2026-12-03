import { z } from 'zod';

const PUSH_HOST_SUFFIXES = [
  'fcm.googleapis.com',
  'push.services.mozilla.com',
  'push.apple.com',
  'notify.windows.com',
];

function isKnownPushService(value) {
  try {
    const { protocol, hostname } = new URL(value);

    return (
      protocol === 'https:' &&
      PUSH_HOST_SUFFIXES.some(
        (suffix) => hostname === suffix || hostname.endsWith(`.${suffix}`),
      )
    );
  } catch {
    return false;
  }
}

const endpoint = z
  .string()
  .max(2048)
  .refine(isKnownPushService, 'Unsupported push service');

export const subscribeSchema = z.object({
  endpoint,
  keys: z.object({
    p256dh: z.string().min(1).max(255),
    auth: z.string().min(1).max(255),
  }),
});

export const unsubscribeSchema = z.object({ endpoint });