/* oxlint-disable typescript/require-await -- the fake browser APIs must return promises */
import { execFileSync } from 'node:child_process';
import { createECDH } from 'node:crypto';
import { once } from 'node:events';
import { createServer } from 'node:https';
import type { AddressInfo } from 'node:net';

import type { Page } from '@playwright/test';

const CERTIFICATE = (() => {
  const pem = execFileSync('openssl', [
    'req',
    '-x509',
    '-newkey',
    'ec',
    '-pkeyopt',
    'ec_paramgen_curve:prime256v1',
    '-nodes',
    '-subj',
    '/CN=127.0.0.1',
    '-keyout',
    '-',
    '-out',
    '-',
  ]).toString();

  return { key: pem, cert: pem };
})();

/** A fake push service that records each notification it receives. */
export const pushService = async () => {
  const received: (string | undefined)[] = [];

  const server = createServer(CERTIFICATE, (request, response) => {
    received.push(request.headers['content-encoding']);

    response.writeHead(201).end();
  });

  server.listen(0, '127.0.0.1');

  await once(server, 'listening');

  const { port } = server.address() as AddressInfo;

  return { endpoint: `https://127.0.0.1:${port}/device`, received, close: () => server.close() };
};

/** Replace the browser's permission and push subscription, which answer `answer`. */
export const fakeBrowserPush = async (
  page: Page,
  endpoint: string,
  answer: NotificationPermission,
) => {
  const fake = {
    endpoint,
    answer,
    keys: {
      p256dh: createECDH('prime256v1').generateKeys().toString('base64url'),
      auth: Buffer.alloc(16, 1).toString('base64url'),
    },
  };

  await page.addInitScript(device => {
    let permission: NotificationPermission = 'default';
    let subscription: PushSubscription | null = null;

    Object.defineProperty(Notification, 'permission', { get: () => permission });

    Notification.requestPermission = async () => {
      permission = device.answer;

      return permission;
    };

    PushManager.prototype.getSubscription = async () => subscription;

    PushManager.prototype.subscribe = async () => {
      subscription = {
        endpoint: device.endpoint,
        toJSON: () => ({ endpoint: device.endpoint, keys: device.keys }),
        unsubscribe: async () => {
          subscription = null;

          return true;
        },
      } as unknown as PushSubscription;

      return subscription;
    };
  }, fake);
};
