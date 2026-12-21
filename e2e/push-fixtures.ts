/* oxlint-disable typescript/require-await -- the fake browser APIs must return promises */
import { execFileSync } from 'node:child_process';
import { createDecipheriv, createECDH, hkdfSync } from 'node:crypto';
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

const device = createECDH('prime256v1');
const devicePublicKey = device.generateKeys();
const deviceAuth = Buffer.alloc(16, 1);

/** The keys of the fake device, as a push subscription gives them. */
export const deviceKeys = {
  p256dh: devicePublicKey.toString('base64url'),
  auth: deviceAuth.toString('base64url'),
};

const decryptRfc8291 = (message: Buffer) => {
  const salt = message.subarray(0, 16);
  const serverPublicKey = message.subarray(21, 86);
  const info = Buffer.concat([Buffer.from('WebPush: info\0'), devicePublicKey, serverPublicKey]);

  const secret = Buffer.from(
    hkdfSync('sha256', device.computeSecret(serverPublicKey), deviceAuth, info, 32),
  );

  const derive = (name: string, length: number) =>
    Buffer.from(hkdfSync('sha256', secret, salt, `Content-Encoding: ${name}\0`, length));

  const decipher = createDecipheriv('aes-128-gcm', derive('aes128gcm', 16), derive('nonce', 12));

  decipher.setAuthTag(message.subarray(-16));

  const padded = Buffer.concat([decipher.update(message.subarray(86, -16)), decipher.final()]);

  return JSON.parse(padded.subarray(0, padded.lastIndexOf(2)).toString()) as {
    title: string;
    body: string;
  };
};

/** A fake push service that records each notification it receives. */
export const pushService = async () => {
  const received: ReturnType<typeof decryptRfc8291>[] = [];

  const server = createServer(CERTIFICATE, (request, response) => {
    const chunks: Buffer[] = [];

    request.on('data', (chunk: Buffer) => {
      chunks.push(chunk);
    });

    request.on('end', () => {
      received.push(decryptRfc8291(Buffer.concat(chunks)));

      response.writeHead(201).end();
    });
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
    keys: deviceKeys,
  };

  await page.addInitScript(subscribed => {
    let permission: NotificationPermission = 'default';
    let subscription: PushSubscription | null = null;

    Object.defineProperty(Notification, 'permission', { get: () => permission });

    Notification.requestPermission = async () => {
      permission = subscribed.answer;

      return permission;
    };

    PushManager.prototype.getSubscription = async () => subscription;

    PushManager.prototype.subscribe = async () => {
      subscription = {
        endpoint: subscribed.endpoint,
        toJSON: () => ({ endpoint: subscribed.endpoint, keys: subscribed.keys }),
        unsubscribe: async () => {
          subscription = null;

          return true;
        },
      } as unknown as PushSubscription;

      return subscription;
    };
  }, fake);
};
