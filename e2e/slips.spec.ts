import { expect, type Page } from '@playwright/test';

import { dayFromNow, goalCard, open, openGoal, progress, signInAsNewUser } from './fixtures';
import { feed, test } from './friend-fixtures';
import { join, members } from './group-fixtures';
import { insertLimit } from './limit-fixtures';

const tap = async (page: Page, button: string) => {
  const isSaved = page.waitForResponse(response => response.request().method() === 'POST');

  await goalCard(page, 'Alcool').getByRole('button', { name: button }).click();

  await isSaved;
};

test('the feed says once that a friend went over their limit, until a correction', async ({
  page,
  db,
  signedInUser,
  lea,
}) => {
  const startDate = dayFromNow(0);

  await insertLimit(db, { userId: signedInUser.id, rhythm: 'weekly', startDate }, 1);

  await page.reload();

  await tap(page, '+1');

  await open(lea.page, '/amis');

  const slip = feed(lea.page).getByText('Camille a craqué : Alcool, au plus 1 verres par semaine');

  await expect(feed(lea.page).getByText('Chiche !')).toBeVisible();

  await expect(slip).toHaveCount(0);

  await tap(page, '+1');

  await tap(page, '+1');

  await lea.page.reload();

  await expect(slip).toHaveCount(1);

  const isSaved = lea.page.waitForResponse(response => response.request().method() === 'POST');

  await feed(lea.page).getByRole('button', { name: '😂' }).first().click();

  await isSaved;

  await open(page, '/amis');

  const received = page.getByRole('region', { name: 'Ils ont réagi' });

  await expect(received.getByRole('listitem')).toContainText([
    'Tu as craqué : Alcool, au plus 1 verres par semaine',
  ]);

  await open(page, '/');

  await openGoal(page, 'Alcool');

  await page.getByRole('button', { name: 'Modifier : Aujourd’hui' }).click();

  await page.getByLabel('Aujourd’hui (verres)').fill('1');

  await page.getByRole('button', { name: 'Enregistrer' }).click();

  await expect(progress(page).getByText('au plus 1 verres par semaine : 1 verres')).toBeVisible();

  await lea.page.reload();

  await expect(feed(lea.page).getByText('Chiche !')).toBeVisible();

  await expect(slip).toHaveCount(0);

  await open(page, '/amis');

  await expect(page.getByRole('heading', { name: 'Tes amis', exact: true })).toBeVisible();

  await expect(received).toHaveCount(0);
});

test('a group takes on a limit, each with their own count, and only the group sees a private slip', async ({
  page,
  db,
  browser,
  lea,
}) => {
  await open(page, '/objectifs/nouveau');

  await page.getByRole('radio', { name: 'En groupe' }).check();

  await page.getByRole('radio', { name: 'Sur l’année' }).check();

  await expect(page.getByRole('radio', { name: 'Un total commun' })).toBeVisible();

  await page.getByRole('radio', { name: 'Au plus' }).check();

  await expect(page.getByRole('radio', { name: 'Un total commun' })).toHaveCount(0);

  await page.getByRole('radio', { name: 'Par semaine' }).check();

  await page.getByLabel('Ta promesse').fill('Alcool');

  await page.getByLabel('Unité').fill('verres');

  await page.getByLabel('Objectif', { exact: true }).fill('1');

  await page.getByRole('button', { name: 'Chiche !' }).click();

  const link = await page.getByLabel('Le lien du groupe').inputValue();

  const goalPath = new URL(page.url()).pathname;

  const zoePage = await browser.newPage();

  await signInAsNewUser(zoePage, db, 'Zoé');

  await open(zoePage, link);

  await expect(zoePage.getByText('Alcool : au plus 1 verres par semaine')).toBeVisible();

  await join(zoePage, link);

  await open(page, '/');

  const card = goalCard(page, 'Alcool');

  await expect(card.getByText('2 sur 2 tiennent bon')).toBeVisible();

  await tap(page, '+1');

  await expect(card.getByText('2 sur 2 tiennent bon')).toBeVisible();

  await tap(page, '+1');

  await expect(card.getByText('1 sur 2 tient bon')).toBeVisible();

  await open(lea.page, '/amis');

  await expect(feed(lea.page).getByText('Rien à signaler')).toBeVisible();

  await open(zoePage, '/');

  await expect(goalCard(zoePage, 'Alcool').getByText('1 sur 2 tient bon')).toBeVisible();

  await open(zoePage, '/amis');

  await expect(
    feed(zoePage).getByText('Camille a craqué : Alcool, au plus 1 verres par semaine'),
  ).toBeVisible();

  await open(page, goalPath);

  await page.getByRole('button', { name: 'Changer l’objectif' }).click();

  await page.getByLabel('Objectif (verres)').fill('0');

  await page.getByRole('button', { name: 'Enregistrer' }).click();

  await expect(members(page)).toContainText([
    'au plus 0 verres par semaine : 2 verres, 2 de trop',
    'au plus 0 verres par semaine : 0 verres',
  ]);

  await open(zoePage, '/');

  await expect(
    goalCard(zoePage, 'Alcool').getByText('au plus 0 verres par semaine : 0 verres'),
  ).toBeVisible();

  await expect(goalCard(zoePage, 'Alcool').getByText('1 sur 2 tient bon')).toBeVisible();

  await zoePage.close();
});
