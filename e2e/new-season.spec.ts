import { expect } from '@playwright/test';

import { entry, goal, goalTarget } from '@/lib/db/goal-schema';

import {
  dayFromNow,
  goalCard,
  open,
  openGoal,
  progress,
  undoButton,
  type Database,
} from './fixtures';
import { test } from './friend-fixtures';

const year = Number(dayFromNow(0).slice(0, 4));

const insertPastGoal = async (
  db: Database,
  userId: string,
  { title, rhythm }: { title: string; rhythm: 'daily' | 'yearly' },
) => {
  const startDate = `${year - 1}-12-01`;

  const [{ goalId }] = await db
    .insert(goal)
    .values({ userId, title, unit: 'pages', rhythm, visibility: 'public', startDate })
    .returning({ goalId: goal.id });

  await db.insert(goalTarget).values({ goalId, appliesFrom: startDate, target: 2 });

  await db
    .insert(entry)
    .values(['03', '04', '05'].map(day => ({ goalId, day: `${year - 1}-12-${day}`, amount: 2 })));
};

test('a user keeps, adjusts and drops the goals of the past year', async ({
  page,
  db,
  signedInUser,
  lea,
}) => {
  await insertPastGoal(db, signedInUser.id, { title: 'Lire', rhythm: 'daily' });

  await insertPastGoal(db, signedInUser.id, { title: 'Écrire', rhythm: 'yearly' });

  await insertPastGoal(db, signedInUser.id, { title: 'Courir', rhythm: 'daily' });

  await page.reload();

  const block = page.getByRole('region', { name: `Ton année ${year - 1} est finie` });

  await expect(block.getByRole('listitem')).toHaveCount(3);

  await expect(page.getByRole('button', { name: /^\+1/u })).toHaveCount(0);

  await expect(page.getByRole('link', { name: 'Ajouter' })).toBeVisible();

  await open(lea.page, `/amis/${signedInUser.id}`);

  await expect(lea.page.getByText('Aucun objectif public')).toBeVisible();

  await page.getByRole('button', { name: 'Continuer' }).click();

  await block.getByRole('button', { name: 'Garder : Lire' }).click();

  await expect(block.getByRole('listitem')).toHaveCount(2);

  await expect(goalCard(page, 'Lire').getByText('0 sur 2 pages aujourd’hui')).toBeVisible();

  await block.getByRole('button', { name: 'Adapter : Écrire' }).click();

  await page.getByLabel('Ta promesse').fill('Écrire mieux');

  await page.getByLabel('Objectif (pages)').fill('5');

  await page.getByRole('button', { name: 'Enregistrer' }).click();

  await expect(goalCard(page, 'Écrire mieux').getByText(`0 sur 5 pages en ${year}`)).toBeVisible();

  await expect(block.getByRole('listitem')).toHaveCount(1);

  await block.getByRole('button', { name: 'Abandonner : Courir' }).click();

  await block.getByRole('button', { name: 'Oui, j’abandonne' }).click();

  await expect(block).toBeHidden();

  await expect(page.getByText('Courir')).toHaveCount(0);

  await goalCard(page, 'Lire').getByRole('button', { name: '+1' }).click();

  await expect(undoButton(page)).toBeVisible();

  await openGoal(page, 'Lire');

  await expect(progress(page).getByText('Record : 3')).toBeVisible();

  await lea.page.reload();

  await expect(goalCard(lea.page, 'Lire').getByText('1 sur 2 pages aujourd’hui')).toBeVisible();
});
