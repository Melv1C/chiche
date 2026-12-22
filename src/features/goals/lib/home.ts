import type { Direction } from './limit';
import type { Rhythm } from './periods';
import { isReached, isRest } from './target';

interface Goal {
  direction: Direction;
  target: number;
}

export type Section = 'todo' | 'calm' | 'done';

/** Where a goal stands on the home page once its amount is `amount`: left to do now, not urgent, or done. A limit is never done. */
export const sectionOf = (
  { hasStarted, rhythm, ...goal }: Goal & { hasStarted: boolean; rhythm: Rhythm },
  amount: number,
) => {
  if (!hasStarted || goal.direction === 'less' || isRest(goal)) {
    return 'calm' satisfies Section;
  }

  if (isReached({ amount, target: goal.target })) {
    return 'done' satisfies Section;
  }

  return rhythm === 'monthly' || rhythm === 'yearly'
    ? ('calm' satisfies Section)
    : ('todo' satisfies Section);
};

/** How full the disc of a goal is, from 0 to 1. A limit starts full, and each unit logged empties it. */
export const levelOf = ({ direction, target }: Goal, amount: number) => {
  if (direction === 'less') {
    return Math.max(target === 0 ? 1 - amount : 1 - amount / target, 0);
  }

  return target === 0 ? 0 : Math.min(amount / target, 1);
};

const HUES = 6;

/** The colour of a goal, from its place among the user's goals. */
export const hueOf = (index: number) => index % HUES;
