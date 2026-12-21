import { expect } from '@playwright/test';

import { yearOf } from '@/features/goals/lib/season';

import { dayFromNow, goalCard, open } from './fixtures';
import { feed, test } from './friend-fixtures';
import { insertLimit } from './limit-fixtures';

test('a week under a limit earns its badge when the home page opens, and friends see it', async ({
  page,
  db,
  signedInUser,
  lea,
}) => {
  const startDate = dayFromNow(-7);

  // oxlint-disable-next-line playwright/no-skipped-test
  test.skip(
    yearOf(startDate) < yearOf(dayFromNow(0)),
    'The 7 past days must be in the current year',
  );

  await insertLimit(db, { userId: signedInUser.id, rhythm: 'daily', startDate }, 0);

  await open(lea.page, '/');

  await expect(feed(lea.page).getByText('Rien à signaler')).toBeVisible();

  await page.reload();

  const announcement = page.getByRole('region', { name: 'Nouveaux badges' });

  await expect(announcement.getByText('Une semaine pile')).toBeVisible();

  await expect(announcement.getByText('Chiche !')).toBeVisible();

  await announcement.getByRole('button', { name: 'Continuer' }).click();

  await goalCard(page, 'Alcool').getByRole('button', { name: '+1' }).click();

  await expect(goalCard(page, 'Alcool').getByText('1 verres, 1 de trop')).toBeVisible();

  await expect(announcement.getByRole('paragraph')).toHaveCount(0);

  await lea.page.reload();

  await expect(
    feed(lea.page).getByText('Camille a débloqué le badge « Une semaine pile »'),
  ).toBeVisible();

  await page.getByRole('link', { name: 'Badges' }).click();

  await expect(
    page
      .getByRole('region', { name: 'Débloqués' })
      .getByRole('heading', { name: 'Une semaine pile' }),
  ).toBeVisible();

  await expect(
    page.getByRole('region', { name: 'À débloquer' }).getByText('Note un progrès, une fois.'),
  ).toBeVisible();
});
