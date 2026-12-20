import '@tanstack/react-start/server-only';
import { sendNotification } from 'web-push';

import { env } from '@/lib/env/env';

const keys =
  env.VAPID_PUBLIC_KEY && env.VAPID_PRIVATE_KEY
    ? {
        subject: 'mailto:noreply@chiche.melvyn.be',
        publicKey: env.VAPID_PUBLIC_KEY,
        privateKey: env.VAPID_PRIVATE_KEY,
      }
    : null;

/** The key a browser subscribes with, null when the server cannot sign notifications. */
export const pushPublicKey = keys?.publicKey ?? null;

interface PushDevice {
  endpoint: string;
  p256dh: string;
  auth: string;
}

/** Send a notification to one device. Does nothing without the keys. */
export async function sendPush(
  { endpoint, p256dh, auth }: PushDevice,
  title: string,
  body: string,
) {
  if (!keys) {
    return;
  }

  await sendNotification({ endpoint, keys: { p256dh, auth } }, JSON.stringify({ title, body }), {
    vapidDetails: keys,
  });
}
