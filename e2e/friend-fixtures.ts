import type { Page } from '@playwright/test';

import { friendship } from '@/lib/db/friend-schema';
import { goal, goalTarget } from '@/lib/db/goal-schema';

import { dayFromNow, signInAsNewUser, test as base, type Database } from './fixtures';

/** A test whose user has a friend, Léa, signed in on her own page. */
export const test = base.extend<{ lea: { id: string; page: Page } }>({
  lea: async ({ browser, db, signedInUser }, provide) => {
    const page = await browser.newPage();

    const { id } = await signInAsNewUser(page, db, 'Léa');

    await db.insert(friendship).values([
      { userId: signedInUser.id, friendId: id },
      { userId: id, friendId: signedInUser.id },
    ]);

    await provide({ id, page });

    await page.close();
  },
});

export const insertGoal = async (
  db: Database,
  values: { userId: string; title: string; visibility: 'private' | 'public' },
) => {
  const today = dayFromNow(0);

  const [{ goalId }] = await db
    .insert(goal)
    .values({ ...values, unit: 'pages', rhythm: 'daily', startDate: today })
    .returning({ goalId: goal.id });

  await db.insert(goalTarget).values({ goalId, appliesFrom: today, target: 2 });

  return goalId;
};

export const feed = (page: Page) => page.getByRole('region', { name: 'Du côté de tes amis' });
