import { expect } from '@playwright/test';
import { eq } from 'drizzle-orm';

import { entry, goal, goalTarget } from '@/lib/db/goal-schema';

import { dayFromNow, goalCard, open, progress, test, undoButton, type Database } from './fixtures';

const insertWeeklyGoal = async (db: Database, userId: string, startDate: string) => {
  const [{ goalId }] = await db
    .insert(goal)
    .values({
      userId,
      title: 'Courir',
      unit: 'séances',
      rhythm: 'weekly',
      visibility: 'private',
      startDate,
    })
    .returning({ goalId: goal.id });

  await db.insert(goalTarget).values({ goalId, appliesFrom: startDate, target: 5 });

  return goalId;
};

test('a user edits a goal, and the past week keeps its target', async ({
  page,
  db,
  signedInUser,
}) => {
  const lastWeek = dayFromNow(-7);

  // oxlint-disable-next-line playwright/no-skipped-test
  test.skip(lastWeek.slice(0, 4) !== dayFromNow(0).slice(0, 4), 'The goal must be of this season');

  const goalId = await insertWeeklyGoal(db, signedInUser.id, lastWeek);

  await db.insert(entry).values([
    { goalId, day: lastWeek, amount: 4 },
    { goalId, day: dayFromNow(0), amount: 3 },
  ]);

  await open(page, `/objectifs/${goalId}`);

  await expect(page.getByText('5 séances par semaine')).toBeVisible();

  await page.getByRole('button', { name: 'Changer l’objectif' }).click();

  await expect(page.getByText('L’unité et le rythme ne changent pas')).toBeVisible();

  await page.getByLabel('Ta promesse').fill('Trottiner');

  await page.getByLabel('Objectif (séances)').fill('0');

  await page.getByRole('radio', { name: 'Mes amis aussi' }).check();

  await page.getByRole('button', { name: 'Enregistrer' }).click();

  await expect(page.getByLabel('Objectif (séances)')).toHaveAccessibleDescription(
    'Entre un nombre entier à partir de 1',
  );

  await page.getByLabel('Objectif (séances)').fill('3');

  await page.getByRole('button', { name: 'Enregistrer' }).click();

  await expect(page.getByText('3 séances par semaine')).toBeVisible();

  await page.getByRole('button', { name: 'Changer l’objectif' }).click();

  await expect(page.getByRole('radio', { name: 'Mes amis aussi' })).toBeChecked();

  await expect(progress(page).getByText('3 sur 3 séances cette semaine')).toBeVisible();

  await expect(progress(page).getByText('1 semaine de suite')).toBeVisible();

  await page.getByRole('link', { name: 'Objectifs' }).click();

  await expect(goalCard(page, 'Trottiner')).toBeVisible();
});

test('a user drops a goal, which then takes no entry or change', async ({
  page,
  db,
  signedInUser,
}) => {
  const goalId = await insertWeeklyGoal(db, signedInUser.id, dayFromNow(0));

  await page.reload();

  const card = goalCard(page, 'Courir');
  const added = page.waitForRequest(request => request.method() === 'POST');

  await card.getByRole('button', { name: '+1' }).click();

  const addRequest = await added;

  await expect(undoButton(page)).toBeVisible();

  await card.getByRole('link', { name: 'Courir' }).click();

  await page.getByRole('button', { name: 'Changer l’objectif' }).click();

  const edited = page.waitForRequest(request => request.method() === 'POST');

  await page.getByRole('button', { name: 'Enregistrer' }).click();

  const editRequest = await edited;

  await page.getByRole('button', { name: 'Changer l’objectif' }).click();

  await page.getByRole('button', { name: 'Abandonner l’objectif' }).click();

  await page.getByRole('button', { name: 'Non, je continue' }).click();

  await page.getByRole('button', { name: 'Abandonner l’objectif' }).click();

  await page.getByRole('button', { name: 'Oui, j’abandonne' }).click();

  await expect(page.getByRole('link', { name: 'Créer mon premier objectif' })).toBeVisible();

  for (const request of [addRequest, editRequest]) {
    const replay = await page.request.post(request.url(), {
      headers: await request.allHeaders(),
      data: request.postData(),
    });

    expect(await replay.text()).toContain('Goal not found');
  }

  expect(await db.select().from(entry).where(eq(entry.goalId, goalId))).toStrictEqual([
    { goalId, day: dayFromNow(0), amount: 1 },
  ]);
});
