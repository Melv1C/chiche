import { expect, type Page } from '@playwright/test';
import { eq } from 'drizzle-orm';

import { pushDevice } from '@/lib/db/reminder-schema';

import { open, test } from './fixtures';
import { fakeBrowserPush, pushService } from './push-fixtures';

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

  await expect.poll(() => service.received.map(({ title }) => title)).toEqual(['C’est noté']);

  const devices = () => db.select().from(pushDevice).where(eq(pushDevice.userId, signedInUser.id));

  await expect.poll(devices).toHaveLength(1);

  await page.getByRole('link', { name: 'Réglages' }).click();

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
