import { expect, type Page } from '@playwright/test';

import { goal, goalTarget } from '@/lib/db/goal-schema';

import { open, signInAsNewUser, test } from './fixtures';

const createGoal = async (page: Page, title: string, rhythm: string) => {
  await open(page, '/objectifs/nouveau');

  await page.getByLabel('Ta promesse').fill(title);

  await page.getByLabel('Unité').fill('séances');

  await page.getByLabel('Objectif', { exact: true }).fill('2');

  await page.getByRole('radio', { name: rhythm }).check();

  await page.getByRole('button', { name: 'Chiche !' }).click();

  await expect(page).toHaveURL(/\/$/u);
};

const goalCard = (page: Page, title: string) =>
  page.getByRole('listitem').filter({ has: page.getByRole('heading', { name: title }) });

test('a user creates a first goal, logs progress over the target and undoes it', async ({
  page,
}) => {
  await page.getByRole('link', { name: 'Créer mon premier objectif' }).click();

  await page.getByRole('button', { name: 'Chiche !' }).click();

  await expect(page.getByLabel('Ta promesse')).toHaveAccessibleDescription('Entre ta promesse');

  await expect(page.getByLabel('Unité')).toHaveAccessibleDescription('Entre une unité');

  await expect(page.getByLabel('Objectif', { exact: true })).toHaveAccessibleDescription(
    'Entre un nombre entier à partir de 1',
  );

  await createGoal(page, 'Faire du sport', 'Par semaine');

  const card = goalCard(page, 'Faire du sport');

  await expect(card.getByText('0 sur 2 séances cette semaine')).toBeVisible();

  await card.getByRole('button', { name: '+1' }).dblclick();

  await expect(card.getByText('2 sur 2 séances cette semaine')).toBeVisible();

  await card.getByRole('button', { name: '+1' }).click();

  await expect(card.getByText('3 sur 2 séances cette semaine')).toBeVisible();

  await card.getByRole('button', { name: 'Annuler' }).click();

  await expect(card.getByText('2 sur 2 séances cette semaine')).toBeVisible();

  await expect(card.getByRole('button', { name: 'Annuler' })).toBeEnabled();

  await page.reload();

  await expect(card.getByText('2 sur 2 séances cette semaine')).toBeVisible();
});

test('a goal for next year says when it starts and takes no entry before', async ({
  page,
  db,
  signedInUser,
}) => {
  const startDate = `${new Date().getFullYear() + 1}-01-01`;

  const [{ goalId }] = await db
    .insert(goal)
    .values({
      userId: signedInUser.id,
      title: 'Lire',
      unit: 'livres',
      rhythm: 'yearly',
      visibility: 'private',
      startDate,
    })
    .returning({ goalId: goal.id });

  await db.insert(goalTarget).values({ goalId, appliesFrom: startDate, target: 24 });

  await page.reload();

  const card = goalCard(page, 'Lire');

  await expect(card.getByText('Commence le 1er janvier')).toBeVisible();

  await expect(card.getByRole('button', { name: '+1' })).toBeHidden();
});

test("a user cannot see or change another user's goal", async ({ page, db, browser }) => {
  await createGoal(page, 'Objectif secret', 'Par jour');

  const card = goalCard(page, 'Objectif secret');
  const added = page.waitForRequest(request => request.method() === 'POST');

  await card.getByRole('button', { name: '+1' }).click();

  const request = await added;

  await expect(card.getByRole('button', { name: 'Annuler' })).toBeVisible();

  const otherPage = await browser.newPage();

  await signInAsNewUser(otherPage, db);

  await expect(otherPage.getByRole('link', { name: 'Créer mon premier objectif' })).toBeVisible();

  const replay = await otherPage.request.post(request.url(), {
    headers: await request.allHeaders().then(({ cookie: _cookie, ...headers }) => headers),
    data: request.postData(),
  });

  expect(await replay.text()).toContain('Goal not found');

  await page.reload();

  await expect(card.getByText('1 sur 2 séances aujourd’hui')).toBeVisible();

  await otherPage.close();
});
