import { addMonths } from '@/features/goals/lib/challenge';
import { daysBetween } from '@/features/goals/lib/days-between';
import { acceptsEntries } from '@/features/goals/lib/goal-season';
import type { Direction } from '@/features/goals/lib/limit';
import { periodsBetween, type Rhythm } from '@/features/goals/lib/periods';
import { currentStreak, periodOn } from '@/features/goals/lib/progress';
import { addDays, brusselsDay } from '@/features/goals/lib/season';
import { isReached } from '@/features/goals/lib/target';

interface Goal {
  title: string;
  unit: string;
  rhythm: Rhythm;
  direction?: Direction;
  startDate: string;
  endDate: string | null;
  droppedAt: Date | null;
  /** From oldest to newest */
  targets: { appliesFrom: string; target: number }[];
  /** The user's own, for a shared total too */
  entries: { day: string; amount: number }[];
}

/** The first day of the month before the one that holds `today`. */
export const pastMonth = (today: string) => addMonths(`${today.slice(0, 7)}-01`, -1);

/** The last day of the month that starts on `month`. */
export const lastDayOf = (month: string) => addDays(addMonths(month, 1), -1);

const later = (a: string, b: string) => (a > b ? a : b);

/** Whether a goal ran in the month that starts on `month`, and was not dropped by its last day. A limit never counts. */
export const countsIn = (goal: Goal, month: string) =>
  goal.direction !== 'less' &&
  goal.startDate <= lastDayOf(month) &&
  acceptsEntries(goal, later(goal.startDate, month)) &&
  (goal.droppedAt === null || brusselsDay(goal.droppedAt) > lastDayOf(month));

const periodsIn = (goal: Goal, month: string) => {
  const daysToLast = goal.rhythm === 'weekly' ? 6 : 0;
  const lastDay = lastDayOf(month);

  return periodsBetween(goal.rhythm, addDays(month, -daysToLast), addDays(lastDay, -daysToLast))
    .filter(day => day <= (goal.endDate ?? lastDay))
    .map(day => Object.assign(periodOn(goal, day), { lastDay: addDays(day, daysToLast) }))
    .filter(period => period.target > 0 && (period.period >= goal.startDate || isReached(period)));
};

const activeDays = (goals: Goal[], month: string) => {
  const starts = goals.map(({ startDate }) => startDate).toSorted();
  const days = daysBetween(later(starts[0], month), lastDayOf(month));

  const withEntry = new Set(
    goals.flatMap(({ entries }) =>
      entries.filter(({ amount }) => amount > 0).map(({ day }) => day),
    ),
  );

  return { done: days.filter(day => withEntry.has(day)).length, total: days.length };
};

const DAYS: Record<Rhythm, number> = { daily: 1, weekly: 7, yearly: 0 };

const bestStreak = (goals: Goal[], month: string) =>
  goals
    .filter(({ rhythm }) => rhythm !== 'yearly')
    .flatMap(goal =>
      periodsIn(goal, month)
        .filter(period => isReached(period))
        .map(({ lastDay }) => ({
          rhythm: goal.rhythm,
          length: currentStreak(goal, lastDay)?.streak ?? 0,
        })),
    )
    .filter(({ length }) => length > 0)
    .toSorted((a, b) => b.length * DAYS[b.rhythm] - a.length * DAYS[a.rhythm])
    .at(0) ?? null;

const scoreOf = (goal: Goal, month: string) => {
  if (goal.rhythm === 'yearly') {
    return {
      added: goal.entries
        .filter(({ day }) => day >= month && day <= lastDayOf(month))
        .reduce((total, { amount }) => total + amount, 0),
    };
  }

  const periods = periodsIn(goal, month);

  return { done: periods.filter(period => isReached(period)).length, total: periods.length };
};

const rankOf = (score: ReturnType<typeof scoreOf>) =>
  score.total === undefined ? -1 : score.done / score.total;

/**
 * How the month that starts on `month` went: the active days, the longest streak and the three best kept goals.
 * A week is in the month of its Sunday, and the week of a late start counts only if it is done.
 * Null when no goal ran in the month, or all were dropped by its last day.
 */
export const monthSummary = (goals: Goal[], month: string) => {
  const counted = goals.filter(goal => countsIn(goal, month));

  if (counted.length === 0) {
    return null;
  }

  return {
    active: activeDays(counted, month),
    streak: bestStreak(counted, month),
    goals: counted
      .map(goal => ({
        title: goal.title,
        unit: goal.unit,
        rhythm: goal.rhythm,
        score: scoreOf(goal, month),
      }))
      .filter(({ score }) => score.total !== 0)
      .toSorted((a, b) => rankOf(b.score) - rankOf(a.score))
      .slice(0, 3),
  };
};
