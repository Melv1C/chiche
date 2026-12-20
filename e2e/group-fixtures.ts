import { expect, type Page } from '@playwright/test';

import { goal, goalTarget } from '@/lib/db/goal-schema';
import { goalGroup } from '@/lib/db/group-schema';
import { user } from '@/lib/db/schema';

import { dayFromNow, open, type Database } from './fixtures';

/** A group of new users with the same daily goal, private, whose target is 2. They joined in the order of `names`. */
export const insertGroup = async (
  db: Database,
  names: string[],
  { startDate = dayFromNow(0), droppedAt }: { startDate?: string; droppedAt?: Date } = {},
) => {
  const code = crypto.randomUUID();

  const [{ groupId }] = await db
    .insert(goalGroup)
    .values({ code })
    .returning({ groupId: goalGroup.id });

  const members = names.map((name, index) => {
    const id = crypto.randomUUID();

    return { id, name, email: `${id}@example.com`, createdAt: new Date(Date.now() + index) };
  });

  await db.insert(user).values(members);

  const goals = await db
    .insert(goal)
    .values(
      members.map(({ id: userId, createdAt }) => ({
        userId,
        groupId,
        createdAt,
        droppedAt,
        startDate,
        title: 'Pompes',
        unit: 'pompes',
        rhythm: 'daily' as const,
        visibility: 'private' as const,
      })),
    )
    .returning({ goalId: goal.id });

  await db
    .insert(goalTarget)
    .values(goals.map(({ goalId }) => ({ goalId, appliesFrom: startDate, target: 2 })));

  return { groupId, link: `/invitation/${code}`, goalIds: goals.map(({ goalId }) => goalId) };
};

export const members = (page: Page) =>
  page.getByRole('region', { name: 'Ton groupe' }).getByRole('listitem');

export const join = async (page: Page, link: string, visibility = 'Juste le groupe') => {
  await open(page, link);

  await page.getByRole('radio', { name: visibility }).check();

  await page.getByRole('button', { name: 'Rejoindre' }).click();

  await expect(members(page).first()).toBeVisible();
};
