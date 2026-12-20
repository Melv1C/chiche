import type { Page } from '@playwright/test';

import { mondayOf } from '@/features/goals/lib/periods';
import { addDays } from '@/features/goals/lib/season';
import { entry, goal, goalTarget } from '@/lib/db/goal-schema';
import { goalGroup } from '@/lib/db/group-schema';

import { dayFromNow, signInAsNewUser, type Database } from './fixtures';
import { test as base } from './friend-fixtures';

/** How many days from today the Monday of this week is. */
export const thisMonday = () => {
  const today = dayFromNow(0);

  return (Date.parse(mondayOf(today)) - Date.parse(today)) / 86_400_000;
};

/** A challenge, private by default, whose target goes from 1 up by 1 a day or week, or through `targets`. `length` counts its days or weeks, and `done` lists those to fill on their first day, from 0. */
export const insertChallenge = async (
  db: Database,
  userId: string,
  {
    rhythm = 'daily',
    from,
    length,
    done = [],
    visibility = 'private',
    groupId,
    targets = Array.from({ length }, (_, index) => index + 1),
  }: {
    rhythm?: 'daily' | 'weekly';
    from: number;
    length: number;
    done?: number[];
    visibility?: 'private' | 'public';
    groupId?: string;
    targets?: number[];
  },
) => {
  const startDate = dayFromNow(from);
  const period = rhythm === 'weekly' ? 7 : 1;

  const [{ goalId }] = await db
    .insert(goal)
    .values({
      userId,
      groupId,
      title: 'Pompes',
      unit: 'pompes',
      rhythm,
      visibility,
      startDate,
      endDate: addDays(startDate, length * period - 1),
    })
    .returning({ goalId: goal.id });

  await db.insert(goalTarget).values(
    targets.map((target, index) => ({
      goalId,
      appliesFrom: addDays(startDate, index * period),
      target,
    })),
  );

  if (done.length > 0) {
    await db.insert(entry).values(
      done.map(index => ({
        goalId,
        day: addDays(startDate, index * period),
        amount: targets[index],
      })),
    );
  }

  return goalId;
};

/** A test whose user has Zoé in their groups, who is not a friend. */
export const test = base.extend<{ zoe: { id: string; page: Page } }>({
  zoe: async ({ browser, db }, provide) => {
    const page = await browser.newPage();

    const { id } = await signInAsNewUser(page, db, 'Zoé');

    await provide({ id, page });

    await page.close();
  },
});

/** A group whose challenge has one member, with the link to join it. */
export const insertChallengeGroup = async (
  db: Database,
  userId: string,
  values: Parameters<typeof insertChallenge>[2],
) => {
  const code = crypto.randomUUID();

  const [{ groupId }] = await db
    .insert(goalGroup)
    .values({ code })
    .returning({ groupId: goalGroup.id });

  const goalId = await insertChallenge(db, userId, { ...values, groupId });

  return { groupId, goalId, link: `/invitation/${code}` };
};
