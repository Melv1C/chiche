import { expect, type Page } from '@playwright/test';

import { goal, goalTarget } from '@/lib/db/goal-schema';
import { goalGroup } from '@/lib/db/group-schema';
import { user } from '@/lib/db/schema';

import { dayFromNow, open, type Database } from './fixtures';

/** A group with the same daily goal, private, whose target is 2, or the same shared total, whose target is 10, over the year or until `endDate`. Each name makes a new user, beside the existing users. They joined in the order of `people`. */
export const insertGroup = async (
  db: Database,
  people: (string | { id: string })[],
  {
    startDate = dayFromNow(0),
    endDate,
    droppedAt,
    isShared = false,
  }: { startDate?: string; endDate?: string; droppedAt?: Date; isShared?: boolean } = {},
) => {
  const code = crypto.randomUUID();

  const [{ groupId }] = await db
    .insert(goalGroup)
    .values({ code, isShared })
    .returning({ groupId: goalGroup.id });

  const names = people.filter(person => typeof person === 'string');

  const newUsers = names.map(name => {
    const id = crypto.randomUUID();

    return { id, name, email: `${id}@example.com` };
  });

  await db.insert(user).values(newUsers);

  const members = people.map((person, index) => ({
    id: typeof person === 'string' ? newUsers[names.indexOf(person)].id : person.id,
    createdAt: new Date(Date.now() + index),
  }));

  const goals = await db
    .insert(goal)
    .values(
      members.map(({ id: userId, createdAt }) => ({
        userId,
        groupId,
        createdAt,
        droppedAt,
        startDate,
        endDate,
        title: isShared ? 'Vélo' : 'Pompes',
        unit: isShared ? 'km' : 'pompes',
        rhythm: isShared ? ('yearly' as const) : ('daily' as const),
        visibility: 'private' as const,
      })),
    )
    .returning({ goalId: goal.id });

  await db
    .insert(goalTarget)
    .values(
      goals.map(({ goalId }) => ({ goalId, appliesFrom: startDate, target: isShared ? 10 : 2 })),
    );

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
