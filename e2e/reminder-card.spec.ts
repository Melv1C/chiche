/* oxlint-disable typescript/require-await -- the fake browser APIs must return promises */
import { execFileSync } from 'node:child_process';
import { createECDH } from 'node:crypto';
import { once } from 'node:events';
import { createServer } from 'node:https';
import type { AddressInfo } from 'node:net';

import { expect, type Page } from '@playwright/test';
import { eq } from 'drizzle-orm';

import { pushDevice } from '@/lib/db/reminder-schema';

import { open, test } from './fixtures';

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

const pushService = async () => {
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

const fakeBrowserPush = async (page: Page, endpoint: string, answer: NotificationPermission) => {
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

const card = (page: Page) => page.getByRole('region', { name: 'Je te relance le soir ?' });

test('« Activer » saves the device, sends « C’est noté » and signing out removes it', async ({
  page,
  db,
  signedInUser,
}) => {
  const service = await pushService();

  await fakeBrowserPush(page, service.endpoint, 'granted');

  await open(page, '/');

  await card(page).getByRole('button', { name: 'Activer' }).click();

  await expect(card(page)).toBeHidden();

  await expect.poll(() => service.received).toEqual(['aes128gcm']);

  const devices = () => db.select().from(pushDevice).where(eq(pushDevice.userId, signedInUser.id));

  await expect.poll(devices).toHaveLength(1);

  await page.getByRole('button', { name: 'Se déconnecter' }).click();

  await expect(page).toHaveURL(/connexion/u);

  expect(await devices()).toHaveLength(0);

  service.close();
});

test('once refused, the card stays hidden', async ({ page }) => {
  await fakeBrowserPush(page, 'https://127.0.0.1:9/device', 'denied');

  await open(page, '/');

  await card(page).getByRole('button', { name: 'Activer' }).click();

  await expect(card(page)).toBeHidden();

  await open(page, '/');

  await expect(page.getByRole('link', { name: 'Créer mon premier objectif' })).toBeVisible();

  await expect(card(page)).toBeHidden();
});

test('once closed, the card stays hidden', async ({ page }) => {
  await fakeBrowserPush(page, 'https://127.0.0.1:9/device', 'granted');

  await open(page, '/');

  await card(page).getByRole('button', { name: 'Fermer' }).click();

  await expect(card(page)).toBeHidden();

  await open(page, '/');

  await expect(page.getByRole('link', { name: 'Créer mon premier objectif' })).toBeVisible();

  await expect(card(page)).toBeHidden();
});
