import { excessOf, type Direction } from '@/features/goals/lib/limit';
import type { Rhythm } from '@/features/goals/lib/periods';
import { isReached } from '@/features/goals/lib/target';

export type Mood = 'mocking' | 'surprised' | 'proud' | 'warning' | 'sulking';

/** The mascot's mood when the amount of a limit becomes `amount`. Null for another goal. */
export const limitMood = (
  { direction, target }: { direction: Direction; target: number },
  amount: number,
) => {
  if (direction !== 'less') {
    return null;
  }

  if (excessOf({ direction, amount, target }) > 0) {
    return 'sulking' satisfies Mood;
  }

  return amount > 0 && amount === target ? ('warning' satisfies Mood) : ('mocking' satisfies Mood);
};

/** The mascot's mood when the user opens the home page. Monthly and yearly goals never keep it from being proud, and rest days do not count. A limit makes it sulk once passed, and counts for nothing else. */
export const moodOn = (
  goals: {
    hasStarted: boolean;
    direction?: Direction;
    rhythm: Rhythm;
    amount: number;
    target: number;
  }[],
) => {
  if (goals.some(goal => goal.hasStarted && excessOf(goal) > 0)) {
    return 'sulking' satisfies Mood;
  }

  const started = goals.filter(
    goal => goal.hasStarted && goal.direction !== 'less' && goal.target > 0,
  );

  if (
    started.some(goal => isReached(goal)) &&
    started.every(goal => isReached(goal) || goal.rhythm === 'monthly' || goal.rhythm === 'yearly')
  ) {
    return 'proud' satisfies Mood;
  }

  return started.length > 0 && started.every(goal => goal.amount === 0)
    ? ('sulking' satisfies Mood)
    : ('mocking' satisfies Mood);
};
