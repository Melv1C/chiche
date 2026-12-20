import { createServerFn } from '@tanstack/react-start';

import { unlockBadges } from '@/features/badges/lib/unlock-badges';
import { challengeTargets } from '@/features/goals/lib/challenge';
import { insertGoal } from '@/features/goals/lib/insert-goal';
import { randomTargets } from '@/features/goals/lib/random-targets';
import { brusselsDay } from '@/features/goals/lib/season';
import { requireUser } from '@/lib/auth/require-user';
import { NewChallengeSchema } from '@/schemas/challenge';

/** Today, for the signed-in user to choose the days of a challenge. */
export const fetchToday = createServerFn({ method: 'GET' }).handler(async () => {
  await requireUser();

  return brusselsDay(new Date());
});

/** Create a challenge with all its targets. Returns the badges this unlocks. */
export const createChallenge = createServerFn({ method: 'POST' })
  .validator(NewChallengeSchema)
  .handler(async ({ data }) => {
    const { id: userId } = await requireUser();

    const { title, unit, visibility, startDate, endDate } = data;

    await insertGoal(
      { userId, title, unit, visibility, startDate, endDate, rhythm: 'daily' },
      data.model === 'random' ? randomTargets(data, Math.random) : challengeTargets(data),
    );

    return unlockBadges(userId);
  });
