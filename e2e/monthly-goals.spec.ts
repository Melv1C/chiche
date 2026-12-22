import { expect } from '@playwright/test';
import { eq } from 'drizzle-orm';

import { pastMonth } from '@/features/wrapped/lib/summary';
import { entry, goal } from '@/lib/db/goal-schema';

import { dayFromNow, goalCard, open, openGoal, progress, test, undoButton } from './fixtures';

test('a user creates a monthly goal, reaches it, and starts again the next month', async ({
  page,
  db,
  signedInUser,
}) => {
  await open(page, '/objectifs/nouveau');

  await page.getByLabel('Ta promesse').fill('Lire');

  await page.getByLabel('Unité').fill('livres');

  await page.getByLabel('Objectif', { exact: true }).fill('2');

  await page.getByRole('radio', { name: 'Par mois' }).check();

  await page.getByRole('button', { name: 'Chiche !' }).click();

  const card = goalCard(page, 'Lire');

  await expect(card.getByText('0 sur 2 livres ce mois-ci')).toBeVisible();

  await card.getByRole('button', { name: '+1' }).dblclick();

  await expect(undoButton(page)).toBeEnabled();

  await openGoal(page, 'Lire');

  const opened = progress(page);

  await expect(opened.getByText('2 sur 2 livres ce mois-ci')).toBeVisible();

  await expect(opened.getByText('1 mois de suite')).toBeVisible();

  const month = pastMonth(dayFromNow(0));

  const [{ goalId }] = await db
    .update(goal)
    .set({ startDate: month })
    .where(eq(goal.userId, signedInUser.id))
    .returning({ goalId: goal.id });

  await db.update(entry).set({ day: month }).where(eq(entry.goalId, goalId));

  await page.reload();

  await expect(opened.getByText('0 sur 2 livres ce mois-ci')).toBeVisible();

  await expect(opened.getByText('1 mois de suite')).toBeVisible();

  await expect(opened.getByText('Jokers restants : 1')).toBeVisible();
});
