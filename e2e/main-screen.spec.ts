import { expect } from '@playwright/test';

import { entry, goal, goalTarget } from '@/lib/db/goal-schema';

import { dayFromNow, goalCard, test } from './fixtures';

test('the pods show the progress and the mascot reacts to it', async ({
  page,
  db,
  signedInUser,
}) => {
  const startDate = `${dayFromNow(0).slice(0, 4)}-01-01`;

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
  const pod = card.getByRole('figure', { name: 'Cosse' });

  await expect(mascot).toHaveAccessibleName('Pois chiche, humeur : boudeur');

  await expect(pod).toHaveAccessibleName(/0 sur 2$/u);

  await card.getByRole('button', { name: '+1' }).click();

  await expect(mascot).toHaveAccessibleName('Pois chiche, humeur : surpris');

  await expect(pod).toHaveAccessibleName(/1 sur 2$/u);

  await card.getByRole('button', { name: '+1' }).click();

  await expect(mascot).toHaveAccessibleName('Pois chiche, humeur : fier');

  await card.getByRole('button', { name: 'Annuler' }).click();

  await expect(mascot).toHaveAccessibleName('Pois chiche, humeur : boudeur');

  await expect(card.getByRole('button', { name: 'Annuler' })).toBeEnabled();

  await db.insert(entry).values({ goalId: yearlyId, day: dayFromNow(0), amount: 500_000 });

  await page.setViewportSize({ width: 360, height: 740 });

  await page.reload();

  await expect(mascot).toHaveAccessibleName('Pois chiche, humeur : moqueur');

  await expect(
    goalCard(page, 'Écrire').getByRole('figure', { name: 'Cosse : 500000 sur 1000000 pages' }),
  ).toBeInViewport({ ratio: 1 });
});
