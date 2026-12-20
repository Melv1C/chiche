import { addDays, yearOf } from './season';

interface SeasonGoal {
  startDate: string;
  /** The last day of a challenge. Other goals have none. */
  endDate?: string | null;
  targets: { appliesFrom: string }[];
}

const lastSeason = ({ targets }: SeasonGoal) =>
  Math.max(...targets.map(({ appliesFrom }) => yearOf(appliesFrom)));

/**
 * Whether a goal has started and has not ended: it ends on 31 December, unless the user keeps it,
 * which gives it a target that applies from 1 January. A challenge ends on its last day.
 */
export const acceptsEntries = (goal: SeasonGoal, today: string) =>
  goal.startDate <= today &&
  (goal.endDate ? goal.endDate >= today : lastSeason(goal) >= yearOf(today));

/** Whether a goal has started or is still to start, and has not ended. */
export const isRunning = (goal: SeasonGoal, today: string) =>
  goal.startDate > today || acceptsEntries(goal, today);

/** Whether a goal ended last year and the user has not yet kept it for this one. A challenge never waits. */
export const waitsForChoice = (goal: SeasonGoal, today: string) =>
  !goal.endDate && lastSeason(goal) === yearOf(today) - 1;

/** The days whose amount can be changed, newest first: today and the 7 days before, since the goal's start. None once the goal has ended, except the last days of a challenge. */
export const editableDays = (goal: SeasonGoal, today: string) =>
  goal.endDate || acceptsEntries(goal, today)
    ? Array.from({ length: 8 }, (_, age) => addDays(today, -age)).filter(
        day => day >= goal.startDate && day <= (goal.endDate ?? today),
      )
    : [];
