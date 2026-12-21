import type { Rhythm } from './periods';
import { addDays, yearOf } from './season';

interface SeasonGoal {
  startDate: string;
  /** The last day of a challenge or of a total between two dates. Other goals have none. */
  endDate?: string | null;
  targets: { appliesFrom: string }[];
}

interface DatedGoal {
  rhythm: Rhythm;
  endDate?: string | null;
}

/** Whether a goal is a challenge: a yearly one with an end date is a shared total between two dates. */
export const isChallenge = ({ rhythm, endDate }: DatedGoal) =>
  rhythm !== 'yearly' && Boolean(endDate);

/** Whether the target of a goal can change: never for a challenge, until the last day for a total between two dates. */
export const canChangeTarget = (goal: DatedGoal, today: string) =>
  !goal.endDate || (!isChallenge(goal) && goal.endDate >= today);

const lastSeason = ({ targets }: SeasonGoal) =>
  Math.max(...targets.map(({ appliesFrom }) => yearOf(appliesFrom)));

/**
 * Whether a goal has started and has not ended: it ends on 31 December, unless the user keeps it,
 * which gives it a target that applies from 1 January. A goal with an end date ends on its last day.
 */
export const acceptsEntries = (goal: SeasonGoal, today: string) =>
  goal.startDate <= today &&
  (goal.endDate ? goal.endDate >= today : lastSeason(goal) >= yearOf(today));

/** Whether a goal has started or is still to start, and has not ended. */
export const isRunning = (goal: SeasonGoal, today: string) =>
  goal.startDate > today || acceptsEntries(goal, today);

/** Whether a goal ended last year and the user has not yet kept it for this one. One with an end date never waits. */
export const waitsForChoice = (goal: SeasonGoal, today: string) =>
  !goal.endDate && lastSeason(goal) === yearOf(today) - 1;

/** The days whose amount can be changed, newest first: today and the 7 days before, since the goal's start. None once the goal has ended, except the last days of one with an end date. */
export const editableDays = (goal: SeasonGoal, today: string) =>
  goal.endDate || acceptsEntries(goal, today)
    ? Array.from({ length: 8 }, (_, age) => addDays(today, -age)).filter(
        day => day >= goal.startDate && day <= (goal.endDate ?? today),
      )
    : [];
