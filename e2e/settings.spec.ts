import { devices, expect } from '@playwright/test';
import { eq } from 'drizzle-orm';

import { pushDevice, reminderTime } from '@/lib/db/reminder-schema';

import { open, test } from './fixtures';
import { fakeBrowserPush, pushService } from './push-fixtures';

test('« Réglages » saves the time of the reminder', async ({ page, db, signedInUser }) => {
  await page.getByRole('link', { name: 'Réglages' }).click();

  const time = page.getByLabel('Heure du rappel');

  await expect(time).toHaveValue('20:00');

  await time.selectOption('21 h 45');

  await page.getByRole('button', { name: 'Enregistrer' }).click();

  await expect(page.getByText('C’est noté.')).toBeVisible();

  expect(
    await db.select().from(reminderTime).where(eq(reminderTime.userId, signedInUser.id)),
  ).toEqual([{ userId: signedInUser.id, time: '21:45' }]);

  await open(page, '/reglages');

  await expect(time).toHaveValue('21:45');
});

test('« Désactiver » removes this device only', async ({ page, db, signedInUser }) => {
  const service = await pushService();

  await fakeBrowserPush(page, service.endpoint, 'granted');

  await db.insert(pushDevice).values({
    userId: signedInUser.id,
    endpoint: 'https://127.0.0.1:9/other-device',
    p256dh: 'key',
    auth: 'auth',
  });

  await open(page, '/reglages');

  await page.getByRole('button', { name: 'Activer' }).click();

  await expect(page.getByText('Activé sur cet appareil.', { exact: true })).toBeVisible();

  const endpoints = async () =>
    db
      .select({ endpoint: pushDevice.endpoint })
      .from(pushDevice)
      .where(eq(pushDevice.userId, signedInUser.id));

  expect(await endpoints()).toHaveLength(2);

  await page.getByRole('button', { name: 'Désactiver' }).click();

  await expect(page.getByText('Désactivé sur cet appareil.')).toBeVisible();

  expect(await endpoints()).toEqual([{ endpoint: 'https://127.0.0.1:9/other-device' }]);

  service.close();
});

test('once refused, the page says how to allow Chiche', async ({ page }) => {
  await fakeBrowserPush(page, 'https://127.0.0.1:9/device', 'denied');

  await open(page, '/reglages');

  await page.getByRole('button', { name: 'Activer' }).click();

  await expect(page.getByText(/ouvre les réglages de ton appareil/u)).toBeVisible();
});

test.describe('on an iPhone', () => {
  test.use({ userAgent: devices['iPhone 13'].userAgent });

  test('the page asks to install Chiche first', async ({ page }) => {
    await open(page, '/reglages');

    await expect(page.getByText(/Installe d’abord Chiche sur ton écran d’accueil/u)).toBeVisible();
  });
});
