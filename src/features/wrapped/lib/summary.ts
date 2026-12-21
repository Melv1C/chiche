import { addMonths } from '@/features/goals/lib/challenge';
import { daysBetween } from '@/features/goals/lib/days-between';
import { acceptsEntries } from '@/features/goals/lib/goal-season';
import type { Direction } from '@/features/goals/lib/limit';
import {
  nextPeriod,
  PERIOD_START,
  periodsBetween,
  type Rhythm,
} from '@/features/goals/lib/periods';
import { currentStreak, periodOn } from '@/features/goals/lib/progress';
import { addDays, brusselsDay } from '@/features/goals/lib/season';
import { isOnTrack, isRest } from '@/features/goals/lib/target';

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

/** Whether a goal ran in the month that starts on `month`, and was not dropped by its last day. */
export const countsIn = (goal: Goal, month: string) =>
  goal.startDate <= lastDayOf(month) &&
  acceptsEntries(goal, later(goal.startDate, month)) &&
  (goal.droppedAt === null || brusselsDay(goal.droppedAt) > lastDayOf(month));

const periodsIn = (goal: Goal, month: string) => {
  const monthEnd = lastDayOf(month);

  return periodsBetween(goal.rhythm, PERIOD_START[goal.rhythm](month), monthEnd)
    .map(day =>
      Object.assign(periodOn(goal, day), {
        direction: goal.direction,
        lastDay: addDays(nextPeriod(goal.rhythm, day), -1),
      }),
    )
    .filter(
      ({ period, lastDay }) =>
        lastDay >= goal.startDate && lastDay <= monthEnd && period <= (goal.endDate ?? monthEnd),
    )
    .filter(period => !isRest(period) && (period.period >= goal.startDate || isOnTrack(period)));
};

const daysSinceStart = (goals: Goal[], month: string) => {
  const starts = goals.map(({ startDate }) => startDate).toSorted();

  return daysBetween(later(starts[0], month), lastDayOf(month));
};

const activeDays = (goals: Goal[], month: string) => {
  const days = daysSinceStart(goals, month);

  const withEntry = new Set(
    goals.flatMap(({ entries }) =>
      entries.filter(({ amount }) => amount > 0).map(({ day }) => day),
    ),
  );

  return {
    direction: 'more' as const,
    done: days.filter(day => withEntry.has(day)).length,
    total: days.length,
  };
};

const isHeldOn = (goal: Goal, day: string, month: string) =>
  isOnTrack({
    direction: 'less',
    ...periodOn(
      {
        ...goal,
        targets: goal.targets.filter(({ appliesFrom }) => appliesFrom <= lastDayOf(month)),
        entries: goal.entries.filter(entry => entry.day <= day),
      },
      day,
    ),
  });

const heldDays = (limits: Goal[], month: string) => {
  const days = daysSinceStart(limits, month);

  return {
    direction: 'less' as const,
    done: days.filter(day => limits.every(limit => isHeldOn(limit, day, month))).length,
    total: days.length,
  };
};

const bigFigure = (goals: Goal[], month: string) => {
  const toReach = goals.filter(({ direction }) => direction !== 'less');

  return toReach.length > 0 ? activeDays(toReach, month) : heldDays(goals, month);
};

const DAYS: Record<Rhythm, number> = { daily: 1, weekly: 7, monthly: 31, yearly: 0 };

const streakAfter = (goal: Goal, lastDay: string) =>
  currentStreak(
    { ...goal, entries: goal.entries.filter(({ day }) => day <= lastDay) },
    addDays(lastDay, 1),
  )?.streak ?? 0;

const bestStreak = (goals: Goal[], month: string) =>
  goals
    .filter(({ rhythm }) => rhythm !== 'yearly')
    .flatMap(goal =>
      periodsIn(goal, month)
        .filter(period => isOnTrack(period))
        .map(({ lastDay }) => ({
          rhythm: goal.rhythm,
          length: streakAfter(goal, lastDay),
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

  if (goal.rhythm === 'monthly' && periods.length > 0) {
    const [{ amount, target }] = periods;

    return { amount, target };
  }

  return { done: periods.filter(period => isOnTrack(period)).length, total: periods.length };
};

const rankOf = ({
  direction,
  score,
}: {
  direction?: Direction;
  score: ReturnType<typeof scoreOf>;
}) => {
  if (score.amount !== undefined) {
    return direction === 'less'
      ? Number(isOnTrack({ direction, ...score }))
      : Math.min(score.amount / score.target, 1);
  }

  return score.total === undefined ? -1 : score.done / score.total;
};

/**
 * How the month that starts on `month` went: the active days, or with limits only the held ones, the longest streak and the three best kept goals.
 * A week is in the month of its Sunday, and the week or month of a late start counts only if it is done.
 * Null when no goal ran in the month, or all were dropped by its last day.
 */
export const monthSummary = (goals: Goal[], month: string) => {
  const counted = goals.filter(goal => countsIn(goal, month));

  if (counted.length === 0) {
    return null;
  }

  return {
    days: bigFigure(counted, month),
    streak: bestStreak(counted, month),
    goals: counted
      .map(goal => ({
        title: goal.title,
        unit: goal.unit,
        direction: goal.direction,
        rhythm: goal.rhythm,
        score: scoreOf(goal, month),
      }))
      .filter(({ score }) => score.total !== 0)
      .toSorted((a, b) => rankOf(b) - rankOf(a))
      .slice(0, 3),
  };
};
