import { isChallenge } from './goal-season';
import { targetOn } from './progress';

/** Whether an amount reaches its target. A rest day, whose target is 0, never does. */
export const isReached = ({ amount, target }: { amount: number; target: number }) =>
  target > 0 && amount >= target;

/** The target to show today: 0 for a challenge to come, whose first target stays a surprise. `targets` go from oldest to newest. */
export const shownTarget = (
  {
    rhythm,
    startDate,
    endDate,
    targets,
  }: {
    rhythm: 'daily' | 'weekly' | 'yearly';
    startDate: string;
    endDate: string | null;
    targets: { appliesFrom: string; target: number }[];
  },
  today: string,
) => (isChallenge({ rhythm, endDate }) && startDate > today ? 0 : targetOn(targets, today));
