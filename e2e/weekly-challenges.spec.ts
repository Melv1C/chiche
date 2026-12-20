import { expect } from '@playwright/test';
import { and, eq } from 'drizzle-orm';

import { mondayOf } from '@/features/goals/lib/periods';
import { addDays } from '@/features/goals/lib/season';
import { entry, goal, goalTarget } from '@/lib/db/goal-schema';

import { insertChallenge, thisMonday } from './challenge-fixtures';
import { dayFromNow, goalCard, open } from './fixtures';
import { feed, test } from './friend-fixtures';

test('a user takes on a challenge with an effort each week', async ({ page, db, signedInUser }) => {
  await open(page, '/defis/nouveau');

  await page.getByLabel('Ton défi').fill('Courir');

  await page.getByLabel('Unité').fill('km');

  await page.getByRole('radio', { name: 'Par semaine' }).check();

  const firstDay = page.getByLabel('Premier jour');
  const lastDay = page.getByLabel('Dernier jour');
  const monday = mondayOf(dayFromNow(6));

  const daysOf = async (select: typeof firstDay) =>
    select
      .getByRole('option')
      .evaluateAll(options => options.map(option => (option as HTMLOptionElement).value));

  const mondays = await daysOf(firstDay);

  const sundays = await daysOf(lastDay);

  expect(mondays[0]).toBe(monday);

  expect(mondays.filter(day => new Date(day).getUTCDay() !== 1)).toStrictEqual([]);

  expect(sundays[0]).toBe(addDays(monday, 13));

  expect(sundays.filter(day => new Date(day).getUTCDay() !== 0)).toStrictEqual([]);

  await expect(page.getByRole('radio', { name: 'Chaque jour' })).toHaveCount(0);

  await page.getByLabel('Quantité au départ').fill('10');

  await page.getByLabel('Augmentation').fill('2');

  await expect(page.getByText('De 10 à 16 km. 52 au total.')).toBeVisible();

  await firstDay.selectOption(mondays[1]);

  await expect(lastDay).toHaveValue(addDays(mondays[1], 20));

  await expect(page.getByText('De 10 à 14 km. 36 au total.')).toBeVisible();

  await page.getByRole('radio', { name: 'Au hasard' }).check();

  await expect(page.getByText('De 5 à 20 km.', { exact: true })).toBeVisible();

  await expect(page.getByText('Des jours de repos ?')).toHaveCount(0);

  await page.getByRole('button', { name: 'Chiche !' }).click();

  await expect(goalCard(page, 'Courir').getByText(/^Commence le/u)).toBeVisible();

  const targets = await db
    .select({ appliesFrom: goalTarget.appliesFrom })
    .from(goalTarget)
    .innerJoin(goal, eq(goal.id, goalTarget.goalId))
    .where(eq(goal.userId, signedInUser.id))
    .orderBy(goalTarget.appliesFrom);

  expect(targets.map(({ appliesFrom }) => appliesFrom)).toStrictEqual(mondays.slice(1, 4));
});

test('a user spreads an effort over the week, and takes back exactly what « Fait » added', async ({
  page,
  db,
  lea,
  signedInUser,
}) => {
  const goalId = await insertChallenge(db, signedInUser.id, {
    rhythm: 'weekly',
    from: thisMonday() - 14,
    length: 4,
    targets: [70_001, 70_002, 70_003, 80_004],
    done: [0],
    visibility: 'public',
  });

  const today = and(eq(entry.goalId, goalId), eq(entry.day, dayFromNow(0)));

  await page.reload();

  const card = goalCard(page, 'Pompes');

  await expect(card.getByText('1 semaine sur 2')).toBeVisible();

  await expect(
    card.getByRole('figure', { name: 'Cosse : semaine 3 sur 4, 1 faite, 1 manquée' }),
  ).toBeVisible();

  await expect(card.locator('figure svg')).toHaveCount(4);

  await card.getByRole('button', { name: '+1' }).click();

  await expect(card.getByRole('button', { name: 'Annuler' })).toBeVisible();

  await db.update(entry).set({ amount: 3 }).where(today);

  await card.getByRole('button', { name: 'Fait' }).click();

  await expect(card.getByText('70003 sur 70003 pompes cette semaine')).toBeVisible();

  await expect(card.getByText('2 semaines sur 3')).toBeVisible();

  await expect(card.getByRole('button', { name: 'Fait' })).toHaveCount(0);

  await expect
    .poll(async () => db.select().from(entry).where(today))
    .toMatchObject([{ amount: 70_003 }]);

  await open(lea.page, '/');

  await expect(
    feed(lea.page).getByText('Camille a tenu son défi de la semaine : Pompes, 70003 pompes'),
  ).toBeVisible();

  const shown = await Promise.all([
    page.request.get('/'),
    page.request.get(`/objectifs/${goalId}`),
    lea.page.request.get(`/amis/${signedInUser.id}`),
  ]);

  for (const response of shown) {
    const body = await response.text();

    expect(body).toContain('Pompes');

    expect(body).not.toContain('80004');
  }

  const undone = page.waitForResponse(response => response.request().method() === 'POST');

  await card.getByRole('button', { name: 'Annuler' }).click();

  await undone;

  await page.reload();

  await expect(card.getByText('3 sur 70003 pompes cette semaine')).toBeVisible();
});
