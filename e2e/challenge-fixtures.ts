import { addDays } from '@/features/goals/lib/season';
import { entry, goal, goalTarget } from '@/lib/db/goal-schema';

import { dayFromNow, type Database } from './fixtures';

/** A challenge, private by default, whose target goes from 1 up by 1 a day, or through `targets`. `done` lists the days to fill, from 0. */
export const insertChallenge = async (
  db: Database,
  userId: string,
  {
    from,
    length,
    done = [],
    visibility = 'private',
    targets = Array.from({ length }, (_, index) => index + 1),
  }: {
    from: number;
    length: number;
    done?: number[];
    visibility?: 'private' | 'public';
    targets?: number[];
  },
) => {
  const startDate = dayFromNow(from);

  const [{ goalId }] = await db
    .insert(goal)
    .values({
      userId,
      title: 'Pompes',
      unit: 'pompes',
      rhythm: 'daily',
      visibility,
      startDate,
      endDate: addDays(startDate, length - 1),
    })
    .returning({ goalId: goal.id });

  await db
    .insert(goalTarget)
    .values(
      targets.map((target, index) => ({ goalId, appliesFrom: addDays(startDate, index), target })),
    );

  if (done.length > 0) {
    await db
      .insert(entry)
      .values(
        done.map(index => ({ goalId, day: addDays(startDate, index), amount: targets[index] })),
      );
  }

  return goalId;
};
