import { addDays, yearOf } from './season';

interface SeasonGoal {
  startDate: string;
  targets: { appliesFrom: string }[];
}

const lastSeason = ({ targets }: SeasonGoal) =>
  Math.max(...targets.map(({ appliesFrom }) => yearOf(appliesFrom)));

/**
 * Whether a goal has started and has not ended: it ends on 31 December, unless the user keeps it,
 * which gives it a target that applies from 1 January.
 */
export const acceptsEntries = (goal: SeasonGoal, today: string) =>
  goal.startDate <= today && lastSeason(goal) >= yearOf(today);

/** Whether a goal ended last year and the user has not yet kept it for this one. */
export const waitsForChoice = (goal: SeasonGoal, today: string) =>
  lastSeason(goal) === yearOf(today) - 1;

/** The days whose amount can be changed, newest first: today and the 7 days before, since the goal's start. None once the goal has ended. */
export const editableDays = (goal: SeasonGoal, today: string) =>
  acceptsEntries(goal, today)
    ? Array.from({ length: 8 }, (_, age) => addDays(today, -age)).filter(
        day => day >= goal.startDate,
      )
    : [];
