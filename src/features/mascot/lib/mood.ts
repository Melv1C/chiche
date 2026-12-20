import { isReached } from '@/features/goals/lib/target';

export type Mood = 'mocking' | 'surprised' | 'proud' | 'sulking';

/** The mascot's mood when the user opens the home page. Yearly goals never keep it from being proud, and rest days do not count. */
export const moodOn = (
  goals: {
    hasStarted: boolean;
    rhythm: 'daily' | 'weekly' | 'yearly';
    amount: number;
    target: number;
  }[],
) => {
  const started = goals.filter(goal => goal.hasStarted && goal.target > 0);

  if (
    started.some(goal => isReached(goal)) &&
    started.every(goal => isReached(goal) || goal.rhythm === 'yearly')
  ) {
    return 'proud' satisfies Mood;
  }

  return started.length > 0 && started.every(goal => goal.amount === 0)
    ? ('sulking' satisfies Mood)
    : ('mocking' satisfies Mood);
};
