import { expect, type Page } from '@playwright/test';
import { and, eq } from 'drizzle-orm';

import { event } from '@/lib/db/event-schema';
import { goal, goalTarget } from '@/lib/db/goal-schema';

import { insertChallenge } from './challenge-fixtures';
import { dayFromNow, dayRows, goalCard, open, openGoal, progress } from './fixtures';
import { test } from './friend-fixtures';

const read = async (reader: Page, path: string) => {
  const response = await reader.request.get(path);

  expect(response.ok()).toBe(true);

  return response.text();
};

test('a user takes on a random challenge and discovers the target of the day', async ({
  page,
  db,
  signedInUser,
}) => {
  await open(page, '/defis/nouveau');

  await page.getByLabel('Ton défi').fill('Courir au hasard');

  await page.getByLabel('Unité').fill('pompes');

  await page.getByRole('radio', { name: 'Au hasard' }).check();

  await expect(page.getByText('De 5 à 20 pompes.', { exact: true })).toBeVisible();

  await page.getByLabel('Minimum').fill('30');

  await page.getByRole('button', { name: 'Chiche !' }).click();

  await expect(page.getByLabel('Maximum')).toHaveAccessibleDescription('Entre au moins le minimum');

  await page.getByLabel('Maximum').fill('32');

  await expect(page.getByText('De 30 à 32 pompes.', { exact: true })).toBeVisible();

  await page.getByLabel('Des jours de repos ?').selectOption('Un jour sur 5');

  await page.getByRole('button', { name: 'Chiche !' }).click();

  const card = goalCard(page, 'Courir au hasard');

  await expect(card).toBeVisible();

  const rows = await db
    .select({ target: goalTarget.target })
    .from(goalTarget)
    .innerJoin(goal, eq(goal.id, goalTarget.goalId))
    .where(eq(goal.userId, signedInUser.id))
    .orderBy(goalTarget.appliesFrom);

  const targets = rows.map(({ target }) => target);

  expect(targets).toHaveLength(30);

  expect(targets.filter(target => target === 0)).toHaveLength(6);

  expect(targets.filter(target => ![0, 30, 31, 32].includes(target))).toStrictEqual([]);

  await expect(
    card.getByText(targets[0] === 0 ? 'Repos' : `0 sur ${targets[0]} pompes aujourd’hui`),
  ).toBeVisible();
});

test('no response holds the target of a later day, for the user and for a friend', async ({
  page,
  db,
  lea,
  signedInUser,
}) => {
  const values = { length: 7, visibility: 'public' as const };

  const currentId = await insertChallenge(db, signedInUser.id, {
    ...values,
    from: -1,
    targets: [70_001, 70_002, 80_003, 80_004, 80_005, 80_006, 80_007],
  });

  const laterId = await insertChallenge(db, signedInUser.id, {
    ...values,
    from: 1,
    targets: [80_011, 80_012, 80_013, 80_014, 80_015, 80_016, 80_017],
  });

  const shown = await Promise.all([
    read(page, '/'),
    read(page, `/objectifs/${currentId}`),
    read(lea.page, `/amis/${signedInUser.id}`),
  ]);

  for (const body of shown) {
    expect(body).toContain('70002');

    expect(body).not.toMatch(/800[01]\d/u);
  }

  expect(await read(page, `/objectifs/${laterId}`)).not.toMatch(/800[01]\d/u);

  expect(await read(lea.page, '/')).not.toMatch(/800[01]\d/u);
});

test('a rest day asks for nothing and counts in no score', async ({
  page,
  db,
  lea,
  signedInUser,
}) => {
  const goalId = await insertChallenge(db, signedInUser.id, {
    from: -2,
    length: 7,
    visibility: 'public',
    targets: [4, 0, 0, 6, 7, 8, 0],
    done: [0],
  });

  await page.reload();

  const card = goalCard(page, 'Pompes');

  await expect(card.getByText('Repos', { exact: true })).toBeVisible();

  await expect(card.getByRole('button')).toHaveCount(0);

  await openGoal(page, 'Pompes');

  await expect(progress(page).getByText('1 jour sur 1')).toBeVisible();

  await expect(
    progress(page).getByRole('figure', { name: 'jour 3 sur 7, 1 fait, 0 manqué, 2 de repos' }),
  ).toBeVisible();

  const days = dayRows(page);

  await expect(days.nth(0)).toContainText('Repos');

  await expect(days.nth(0).getByRole('button')).toHaveCount(0);

  const firstDay = days.nth(2);

  await firstDay.getByRole('button', { name: 'Modifier' }).click();

  await firstDay.getByRole('spinbutton').fill('5');

  const edited = page.waitForRequest(request => request.method() === 'POST');

  await firstDay.getByRole('button', { name: 'Enregistrer' }).click();

  const request = await edited;

  await expect(firstDay.getByText('5 sur 4 pompes')).toBeVisible();

  const onRestDay = (request.postData() ?? '').replace(dayFromNow(-2), dayFromNow(0));

  expect(onRestDay).toContain(dayFromNow(0));

  const response = await page.request.post(request.url(), {
    headers: await request.allHeaders(),
    data: onRestDay,
  });

  expect(await response.text()).toContain('This day cannot be changed');

  const reached = await db
    .select()
    .from(event)
    .where(and(eq(event.goalId, goalId), eq(event.kind, 'reached')));

  expect(reached).toStrictEqual([]);

  await open(lea.page, `/amis/${signedInUser.id}`);

  const friendCard = goalCard(lea.page, 'Pompes');

  await expect(friendCard.getByText('Repos', { exact: true })).toBeVisible();

  await expect(friendCard.getByText('1 jour sur 1')).toBeVisible();
});
