import { expect } from '@playwright/test';

import { entry, goal, goalTarget } from '@/lib/db/goal-schema';

import { dayFromNow, goalCard, test } from './fixtures';

test('a joker saves the streak, and a corrected day gives it back', async ({
  page,
  db,
  signedInUser,
}) => {
  // oxlint-disable-next-line playwright/no-skipped-test
  test.skip(Number(dayFromNow(0).slice(8)) < 4, 'The 3 past days must be in the current month');

  const startDate = dayFromNow(-3);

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

  await db.insert(goalTarget).values({ goalId, appliesFrom: startDate, target: 24 });

  await db.insert(entry).values([
    { goalId, day: dayFromNow(-3), amount: 24 },
    { goalId, day: dayFromNow(-1), amount: 24 },
    { goalId, day: dayFromNow(0), amount: 23 },
  ]);

  await page.reload();

  const card = goalCard(page, 'Lire');

  await expect(card.getByText('2 jours de suite')).toBeVisible();

  await expect(card.getByText('Record : 2')).toBeVisible();

  await expect(card.getByText('Jokers restants : 1')).toBeVisible();

  await card.getByRole('button', { name: '+1' }).click();

  await expect(card.getByText('3 jours de suite')).toBeVisible();

  await expect(card.getByRole('button', { name: 'Annuler' })).toBeVisible();

  await card.getByRole('link', { name: 'Lire' }).click();

  const missedDay = page.getByRole('listitem').nth(2);

  await missedDay.getByRole('button', { name: 'Modifier' }).click();

  await missedDay.getByRole('spinbutton').fill('24');

  await missedDay.getByRole('button', { name: 'Enregistrer' }).click();

  await expect(missedDay.getByText('24 pages')).toBeVisible();

  await page.getByRole('link', { name: 'Retour à mes objectifs' }).click();

  await expect(card.getByText('4 jours de suite')).toBeVisible();

  await expect(card.getByText('Record : 4')).toBeVisible();

  await expect(card.getByText('Jokers restants : 2')).toBeVisible();
});
