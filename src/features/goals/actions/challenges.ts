import { createServerFn } from '@tanstack/react-start';
import { eq } from 'drizzle-orm';

import { unlockBadges } from '@/features/badges/lib/unlock-badges';
import { challengeTargets } from '@/features/goals/lib/challenge';
import { insertNewGoal } from '@/features/goals/lib/insert-goal';
import { randomTargets } from '@/features/goals/lib/random-targets';
import { requireOwnGoal } from '@/features/goals/lib/require-own-goal';
import { brusselsDay } from '@/features/goals/lib/season';
import { requireUser } from '@/lib/auth/require-user';
import { db } from '@/lib/db/db';
import { goal } from '@/lib/db/goal-schema';
import { NewChallengeSchema } from '@/schemas/challenge';
import { GoalIdSchema } from '@/schemas/goal';

/** Today, for the signed-in user to choose the year or the days of a goal. */
export const fetchToday = createServerFn({ method: 'GET' }).handler(async () => {
  await requireUser();

  return brusselsDay(new Date());
});

/** Create a challenge with all its targets, alone or with its group. Returns it with the badges this unlocks. */
export const createChallenge = createServerFn({ method: 'POST' })
  .validator(NewChallengeSchema)
  .handler(async ({ data }) => {
    const { id: userId } = await requireUser();

    const { title, unit, visibility, membership, rhythm, startDate, endDate } = data;

    const goalId = await insertNewGoal(
      { userId, membership, title, unit, visibility, startDate, endDate, rhythm },
      data.model === 'random' ? randomTargets(data, Math.random) : challengeTargets(data),
    );

    return { goalId, badges: await unlockBadges(userId) };
  });

/** Close the summary of a finished challenge or total for good. Returns the badges this unlocks: a last day of rest leaves no other action to earn one. */
export const closeSummary = createServerFn({ method: 'POST' })
  .validator(GoalIdSchema)
  .handler(async ({ data: { goalId } }) => {
    const { userId, endDate } = await requireOwnGoal(goalId);

    if (endDate === null || endDate >= brusselsDay(new Date())) {
      throw new Error('This goal is not over');
    }

    await db.update(goal).set({ summaryClosedAt: new Date() }).where(eq(goal.id, goalId));

    return unlockBadges(userId);
  });
