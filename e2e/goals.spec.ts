import { expect, type Page } from '@playwright/test';

import { editableDays } from '@/features/goals/lib/goal-season';
import { entry, goal, goalTarget } from '@/lib/db/goal-schema';

import {
  dayFromNow,
  dayRows,
  goalCard,
  open,
  openGoal,
  progress,
  signInAsNewUser,
  test,
  undoButton,
  type Database,
} from './fixtures';

const createGoal = async (page: Page, title: string, rhythm: string) => {
  await open(page, '/objectifs/nouveau');

  await page.getByLabel('Ta promesse').fill(title);

  await page.getByLabel('Unité').fill('séances');

  await page.getByLabel('Objectif', { exact: true }).fill('2');

  await page.getByRole('radio', { name: rhythm }).check();

  await page.getByRole('button', { name: 'Chiche !' }).click();

  await expect(page).toHaveURL(/\/$/u);
};

const insertGoal = async (db: Database, userId: string, startDate: string) => {
  const [{ goalId }] = await db
    .insert(goal)
    .values({
      userId,
      title: 'Lire',
      unit: 'livres',
      rhythm: 'yearly',
      visibility: 'private',
      startDate,
    })
    .returning({ goalId: goal.id });

  await db.insert(goalTarget).values({ goalId, appliesFrom: startDate, target: 24 });

  return goalId;
};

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

  await expect(card.getByRole('button')).toHaveCount(0);

  await openGoal(page, 'Faire du sport');

  const opened = progress(page);

  await expect(opened.getByText('2 sur 2 séances cette semaine')).toBeVisible();

  await opened.getByRole('button', { name: '+1' }).click();

  await expect(opened.getByText('3 sur 2 séances cette semaine')).toBeVisible();

  await expect(undoButton(page)).toBeEnabled();

  const { promise: undoSent, resolve: sendUndo } = Promise.withResolvers<undefined>();

  await page.route(
    '**/_serverFn/**',
    async route => {
      await undoSent;

      await route.continue();
    },
    { times: 1 },
  );

  await undoButton(page).click();

  await expect(opened.getByText('2 sur 2 séances cette semaine')).toBeVisible();

  await expect(undoButton(page)).toBeDisabled();

  sendUndo(undefined);

  await expect(undoButton(page)).toHaveCount(0);

  await page.reload();

  await expect(opened.getByText('2 sur 2 séances cette semaine')).toBeVisible();
});

test('a goal for next year says when it starts and takes no entry before', async ({
  page,
  db,
  signedInUser,
}) => {
  const startDate = `${new Date().getFullYear() + 1}-01-01`;

  await insertGoal(db, signedInUser.id, startDate);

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

  await expect(undoButton(page)).toBeVisible();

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

test('a user corrects a past day, and the home page follows', async ({
  page,
  db,
  signedInUser,
}) => {
  const startDate = `${dayFromNow(0).slice(0, 4)}-01-01`;
  const days = editableDays({ startDate, targets: [{ appliesFrom: startDate }] }, dayFromNow(0));

  const goalId = await insertGoal(db, signedInUser.id, startDate);

  await db.insert(entry).values({ goalId, day: days.at(-1) ?? '', amount: 5 });

  await page.reload();

  const card = goalCard(page, 'Lire');

  await expect(card.getByText('5 sur 24 livres')).toBeVisible();

  const correctOldestDay = async (typed: string) => {
    await card.getByRole('link', { name: 'Lire' }).click();

    await expect(dayRows(page)).toHaveCount(days.length);

    const oldest = dayRows(page).last();

    await oldest.getByRole('button', { name: 'Modifier' }).click();

    await expect(oldest.getByRole('spinbutton')).toBeFocused();

    await page.keyboard.type(typed);

    await oldest.getByRole('button', { name: 'Enregistrer' }).click();

    return oldest;
  };

  const oldest = await correctOldestDay('-1');

  await expect(oldest.getByRole('spinbutton')).toHaveAccessibleDescription(
    'Entre un nombre entier à partir de 0',
  );

  await oldest.getByRole('spinbutton').fill('');

  await oldest.getByRole('button', { name: 'Enregistrer' }).click();

  await expect(oldest.getByRole('spinbutton')).toHaveAccessibleDescription(
    'Entre un nombre entier à partir de 0',
  );

  await oldest.getByRole('spinbutton').fill('3');

  await oldest.getByRole('button', { name: 'Enregistrer' }).click();

  await expect(oldest.getByText('3 livres')).toBeVisible();

  await page.getByRole('link', { name: 'Objectifs' }).click();

  await expect(card.getByText('3 sur 24 livres')).toBeVisible();

  await correctOldestDay('0');

  await expect(oldest.getByText('0 livres')).toBeVisible();

  await page.getByRole('link', { name: 'Objectifs' }).click();

  await expect(card.getByText('0 sur 24 livres')).toBeVisible();
});

test('the server refuses a day out of reach and a negative amount', async ({
  page,
  db,
  signedInUser,
}) => {
  const today = dayFromNow(0);

  const goalId = await insertGoal(db, signedInUser.id, today);

  await open(page, `/objectifs/${goalId}`);

  await page.getByRole('button', { name: 'Modifier' }).click();

  await page.getByRole('spinbutton').fill('98765');

  const saved = page.waitForRequest(request => request.method() === 'POST');

  await page.getByRole('button', { name: 'Enregistrer' }).click();

  const request = await saved;

  await expect(page.getByText('98765 livres')).toBeVisible();

  const replayWith = async (from: string, to: string) => {
    const body = request.postData() ?? '';

    expect(body).toContain(from);

    const response = await page.request.post(request.url(), {
      headers: await request.allHeaders(),
      data: body.replace(from, to),
    });

    return response.text();
  };

  for (const day of [dayFromNow(-1), dayFromNow(1)]) {
    expect(await replayWith(today, day)).toContain('This day cannot be changed');
  }

  expect(await replayWith('98765', '-98765')).toContain('Entre un nombre entier à partir de 0');

  await page.reload();

  await expect(page.getByText('98765 livres')).toBeVisible();
});
