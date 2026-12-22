import { expect } from '@playwright/test';

import { entry, goal, goalTarget } from '@/lib/db/goal-schema';

import { dayFromNow, goalCard, test, undoButton } from './fixtures';

test('a goal folds away once done, an undo brings it back, and the mascot reacts', async ({
  page,
  db,
  signedInUser,
}) => {
  const startDate = dayFromNow(0);

  const insertGoal = async (title: string, rhythm: 'daily' | 'yearly', target: number) => {
    const [{ goalId }] = await db
      .insert(goal)
      .values({
        userId: signedInUser.id,
        title,
        unit: 'pages',
        rhythm,
        visibility: 'private',
        startDate,
      })
      .returning({ goalId: goal.id });

    await db.insert(goalTarget).values({ goalId, appliesFrom: startDate, target });

    return goalId;
  };

  await insertGoal('Lire', 'daily', 2);

  const yearlyId = await insertGoal('Écrire', 'yearly', 1_000_000);

  await page.reload();

  const mascot = page.getByRole('img', { name: 'Pois chiche' });
  const card = goalCard(page, 'Lire');
  const headline = page.getByRole('heading', { level: 1 });

  await expect(mascot).toHaveAccessibleName('Pois chiche, humeur : boudeur');

  await expect(headline).toHaveText('Plus qu’un.');

  await card.getByRole('button', { name: '+1' }).click();

  await expect(mascot).toHaveAccessibleName('Pois chiche, humeur : surpris');

  await expect(card.getByText('1 sur 2 pages aujourd’hui')).toBeVisible();

  await card.getByRole('button', { name: '+1' }).click();

  await expect(mascot).toHaveAccessibleName('Pois chiche, humeur : fier');

  await expect(headline).toHaveText('Rien à finir.');

  await expect(
    page.getByRole('region', { name: 'C’est fait' }).getByRole('heading', { name: 'Lire' }),
  ).toBeVisible();

  await undoButton(page).click();

  await expect(mascot).toHaveAccessibleName('Pois chiche, humeur : boudeur');

  await expect(card.getByRole('button', { name: '+1' })).toBeVisible();

  await expect(undoButton(page)).toBeEnabled();

  await db.insert(entry).values({ goalId: yearlyId, day: dayFromNow(0), amount: 500_000 });

  await page.setViewportSize({ width: 360, height: 740 });

  await page.reload();

  await expect(mascot).toHaveAccessibleName('Pois chiche, humeur : moqueur');

  await page.getByRole('button', { name: 'Continuer' }).click();

  await expect(goalCard(page, 'Écrire').getByText('500000 sur 1000000 pages')).toBeInViewport({
    ratio: 1,
  });
});
