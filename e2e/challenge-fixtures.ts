import { addDays } from '@/features/goals/lib/season';
import { entry, goal, goalTarget } from '@/lib/db/goal-schema';

import { dayFromNow, type Database } from './fixtures';

/** A private challenge whose target goes from 1 up by 1 a day. `done` lists the days to fill, from 0. */
export const insertChallenge = async (
  db: Database,
  userId: string,
  { from, length, done = [] }: { from: number; length: number; done?: number[] },
) => {
  const startDate = dayFromNow(from);

  const [{ goalId }] = await db
    .insert(goal)
    .values({
      userId,
      title: 'Pompes',
      unit: 'pompes',
      rhythm: 'daily',
      visibility: 'private',
      startDate,
      endDate: addDays(startDate, length - 1),
    })
    .returning({ goalId: goal.id });

  const targets = Array.from({ length }, (_, index) => ({
    goalId,
    appliesFrom: addDays(startDate, index),
    target: index + 1,
  }));

  await db.insert(goalTarget).values(targets);

  if (done.length > 0) {
    await db
      .insert(entry)
      .values(done.map(index => ({ goalId, day: addDays(startDate, index), amount: index + 1 })));
  }

  return goalId;
};
