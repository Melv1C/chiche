import { spawn } from 'node:child_process';
import { once } from 'node:events';

import { expect } from '@playwright/test';
import { generateVAPIDKeys } from 'web-push';

import { entry, goal, goalTarget } from '@/lib/db/goal-schema';
import { pushDevice } from '@/lib/db/reminder-schema';
import { user } from '@/lib/db/schema';
import { closedWrapped } from '@/lib/db/wrapped-schema';
import { E2E_AUTH_SECRET } from '~/scripts/e2e-env';

import { test as base, type Database } from './fixtures';
import { deviceKeys, pushService } from './push-fixtures';

const clockAt = (now: string) => `
  const offset = Date.parse('${now}') - Date.now();
  globalThis.Date = class extends Date {
    constructor(...args) { super(...(args.length > 0 ? args : [Date.now()])); }
    static now() { return super.now() + offset; }
  };`;

const test = base.extend<{ startServerAt: (now: string) => Promise<{ stop: () => void }> }>({
  // oxlint-disable-next-line eslint/no-empty-pattern
  startServerAt: async ({}, provide, testInfo) => {
    const { publicKey, privateKey } = generateVAPIDKeys();
    const stops: (() => void)[] = [];

    await provide(async now => {
      const server = spawn(
        process.execPath,
        [
          '--import',
          `data:text/javascript,${encodeURIComponent(clockAt(now))}`,
          '.output/server/index.mjs',
        ],
        {
          env: {
            DATABASE_URL: String(testInfo.config.metadata.databaseUrl),
            BETTER_AUTH_SECRET: E2E_AUTH_SECRET,
            VAPID_PUBLIC_KEY: publicKey,
            VAPID_PRIVATE_KEY: privateKey,
            NODE_TLS_REJECT_UNAUTHORIZED: '0',
            PORT: '0',
          },
        },
      );

      const stop = () => {
        server.kill();
      };

      stops.push(stop);

      await once(server.stdout, 'data');

      return { stop };
    });

    for (const stop of stops) {
      stop();
    }
  },
});

const insertUser = async (db: Database, { doneToday }: { doneToday: boolean }) => {
  const id = crypto.randomUUID();

  const service = await pushService();

  await db.insert(user).values({ id, name: 'Camille', email: `${id}@example.com` });

  await db.insert(pushDevice).values({ userId: id, endpoint: service.endpoint, ...deviceKeys });

  const [{ goalId }] = await db
    .insert(goal)
    .values({
      userId: id,
      title: 'Lire',
      unit: 'pages',
      rhythm: 'daily',
      visibility: 'private',
      startDate: '2027-01-01',
    })
    .returning({ goalId: goal.id });

  await db.insert(goalTarget).values({ goalId, appliesFrom: '2027-01-01', target: 2 });

  if (doneToday) {
    await db.insert(entry).values({ goalId, day: '2027-02-01', amount: 2 });
  }

  return { id, service };
};

test('on the 1st, the wrapped is announced once, and a user who closed its card gets the usual reminder', async ({
  db,
  startServerAt,
}) => {
  const { service: announced } = await insertUser(db, { doneToday: true });

  const server = await startServerAt('2027-02-01T20:00:00+01:00');

  await expect
    .poll(() => announced.received)
    .toEqual([
      { title: 'Ton bilan de janvier est prêt', body: 'Prends ton temps. Enfin, pas trop.' },
    ]);

  server.stop();

  const { id, service: reminded } = await insertUser(db, { doneToday: false });

  await db.insert(closedWrapped).values({ userId: id, month: '2027-01-01' });

  await startServerAt('2027-02-01T21:00:00+01:00');

  await expect
    .poll(() => reminded.received.map(({ title }) => title))
    .toEqual(['Il te reste 1 objectif']);

  expect(announced.received).toHaveLength(1);

  announced.close();

  reminded.close();
});
