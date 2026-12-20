import { expect } from '@playwright/test';
import { sql } from 'drizzle-orm';

import { entry, goal, goalTarget } from '@/lib/db/goal-schema';

import { dayFromNow, goalCard, test } from './fixtures';

test('a user unlocks badges, which stay after a correction', async ({ page, db, signedInUser }) => {
  const startDate = dayFromNow(0);

  const [{ goalId }] = await db
    .insert(goal)
    .values({
      userId: signedInUser.id,
      title: 'Lire',
      unit: 'pages',
      rhythm: 'daily',
      visibility: 'private',
      startDate,
    })
    .returning({ goalId: goal.id });

  await db.insert(goalTarget).values({ goalId, appliesFrom: startDate, target: 2 });

  await db.insert(entry).values({ goalId, day: startDate, amount: 2 });

  await page.getByRole('link', { name: 'Badges' }).click();

  const unlocked = page.getByRole('region', { name: 'Débloqués' });
  const locked = page.getByRole('region', { name: 'À débloquer' });

  await expect(locked.getByRole('listitem')).toHaveCount(10);

  await expect(locked.getByText('Tiens 7 jours de suite.')).toBeVisible();

  await expect(page.getByText('Encore 3 badges secrets.')).toBeVisible();

  expect(await page.content()).not.toContain('buffet');

  await page.getByRole('link', { name: 'Objectifs' }).click();

  const card = goalCard(page, 'Lire');
  const announcement = page.getByRole('region', { name: 'Nouveaux badges' });

  await card.getByRole('button', { name: '+1' }).click();

  await expect(announcement.getByText('Premier pois')).toBeVisible();

  await expect(announcement.getByText('C’est pas un buffet')).toBeHidden();

  await announcement.getByRole('button', { name: 'Continuer' }).click();

  await card.getByRole('button', { name: '+1' }).click();

  await expect(announcement.getByText('C’est pas un buffet')).toBeVisible();

  await expect(announcement.getByText('Premier pois')).toBeHidden();

  await announcement.getByRole('button', { name: 'Continuer' }).click();

  await card.getByRole('button', { name: 'Annuler' }).click();

  await expect(card.getByText('3 sur 2 pages')).toBeVisible();

  await page.getByRole('link', { name: 'Badges' }).click();

  await expect(unlocked.getByRole('heading', { name: 'C’est pas un buffet' })).toBeVisible();

  await expect(page.getByText('Encore 2 badges secrets.')).toBeVisible();
});

test('a first goal announces its badge on the home page', async ({ page }) => {
  await page.getByRole('link', { name: 'Créer mon premier objectif' }).click();

  await page.getByLabel('Ta promesse').fill('Courir');

  await page.getByLabel('Unité').fill('séances');

  await page.getByLabel('Objectif', { exact: true }).fill('2');

  await page.getByRole('button', { name: 'Chiche !' }).click();

  await expect(page).toHaveURL(/\/$/u);

  await expect(
    page.getByRole('region', { name: 'Nouveaux badges' }).getByText('Chiche !'),
  ).toBeVisible();

  await page.getByRole('link', { name: 'Voir mes badges' }).click();

  await expect(page.getByRole('heading', { name: 'Chiche !' })).toBeVisible();

  await expect(
    page.getByRole('region', { name: 'Nouveaux badges' }).getByText('Chiche !'),
  ).toBeHidden();
});

test('a failed badge save keeps the action, and the next one announces the badges', async ({
  page,
  db,
  signedInUser,
}) => {
  const constraint = sql.identifier(`refuse_${signedInUser.id}`);

  await db.execute(
    sql`alter table badge add constraint ${constraint} check (user_id <> ${sql.raw(`'${signedInUser.id}'`)})`,
  );

  const card = goalCard(page, 'Courir');
  const announcement = page.getByRole('region', { name: 'Nouveaux badges' });

  try {
    await page.getByRole('link', { name: 'Créer mon premier objectif' }).click();

    await page.getByLabel('Ta promesse').fill('Courir');

    await page.getByLabel('Unité').fill('séances');

    await page.getByLabel('Objectif', { exact: true }).fill('5');

    await page.getByRole('button', { name: 'Chiche !' }).click();

    await expect(page).toHaveURL(/\/$/u);

    await card.getByRole('button', { name: '+1' }).click();

    await card.getByRole('button', { name: 'Annuler' }).click();

    await expect(card.getByText('0 sur 5 séances')).toBeVisible();

    await card.getByRole('button', { name: '+1' }).click();

    await expect(card.getByRole('button', { name: 'Annuler' })).toBeVisible();

    await expect(card.getByText('1 sur 5 séances')).toBeVisible();

    await expect(card.getByRole('alert')).toBeHidden();

    await expect(announcement).toBeHidden();
  } finally {
    await db.execute(sql`alter table badge drop constraint ${constraint}`);
  }

  await card.getByRole('button', { name: '+1' }).click();

  await expect(announcement.getByText('Chiche !')).toBeVisible();

  await expect(announcement.getByText('Premier pois')).toBeVisible();

  await expect(card.getByText('2 sur 5 séances')).toBeVisible();
});
