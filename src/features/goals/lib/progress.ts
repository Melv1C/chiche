import { excessOf, type Direction } from './limit';
import { amountsByPeriod, mondayOf, PERIOD_START, type Rhythm } from './periods';
import { addDays } from './season';

interface Target {
  appliesFrom: string;
  target: number;
}

/** The target in force on `day`, or the first one before any applies. `targets` go from oldest to newest. */
export const targetOn = (targets: Target[], day: string) =>
  (targets.findLast(({ appliesFrom }) => appliesFrom <= day) ?? targets[0]).target;

interface ProgressGoal {
  rhythm: Rhythm;
  /** The last day of a challenge or of a total between two dates */
  endDate?: string | null;
  targets: Target[];
  entries: { day: string; amount: number }[];
  /** For a shared total, the entries of the whole group, those of `entries` included */
  groupEntries?: { day: string; amount: number }[];
}

const periodStart = ({ rhythm, endDate, targets }: ProgressGoal) =>
  rhythm === 'yearly' && endDate ? () => targets[0].appliesFrom : PERIOD_START[rhythm];

/** The amount and the target of the current day, week or year, for the whole group when they share a total. `targets` go from oldest to newest. */
export const currentProgress = (goal: ProgressGoal, today: string) => {
  const start = periodStart(goal)(today);

  return {
    amount: (goal.groupEntries ?? goal.entries)
      .filter(entry => entry.day >= start)
      .reduce((total, entry) => total + entry.amount, 0),
    target: targetOn(goal.targets, today),
  };
};

/** The day, week or year that holds `day`, with its amount and the last target set for it. `targets` go from oldest to newest. */
export const periodOn = (goal: ProgressGoal, day: string) => {
  const startOf = periodStart(goal);
  const period = startOf(day);

  return {
    period,
    amount: (goal.groupEntries ?? goal.entries)
      .filter(entry => startOf(entry.day) === period)
      .reduce((total, entry) => total + entry.amount, 0),
    target: targetOn(
      goal.targets.map(({ appliesFrom, target }) => ({
        appliesFrom: startOf(appliesFrom),
        target,
      })),
      period,
    ),
  };
};

const STREAK_RULES = {
  daily: { periodDays: 1, jokersPerMonth: 2 },
  weekly: { periodDays: 7, jokersPerMonth: 1 },
};

interface StreakGoal {
  rhythm: Rhythm;
  direction?: Direction;
  startDate: string;
  endDate?: string | null;
  targets: Target[];
  entries: { day: string; amount: number }[];
}

const replay = (
  goal: StreakGoal,
  { periodDays, jokersPerMonth }: (typeof STREAK_RULES)['daily'],
  today: string,
) => {
  const startOf = PERIOD_START[goal.rhythm];
  const current = startOf(today);
  const amounts = amountsByPeriod(goal);
  const isLimit = goal.direction === 'less';

  let streak = 0;
  let record = 0;
  let jokersLeft = jokersPerMonth;
  let month = '';
  let hasBouncedBack = false;
  const jokerPeriods = new Set<string>();

  for (
    let period = startOf(goal.startDate);
    period <= current;
    period = addDays(period, periodDays)
  ) {
    if (period.slice(0, 7) !== month) {
      month = period.slice(0, 7);

      jokersLeft = jokersPerMonth;
    }

    const lastDay = period === current ? today : addDays(period, periodDays - 1);

    const amount = amounts.get(period) ?? 0;
    const target = targetOn(goal.targets, lastDay);

    const isKept = isLimit
      ? excessOf({ direction: 'less', amount, target }) === 0
      : amount >= target;

    if (period === current && isKept === isLimit) {
      break;
    }

    if (isKept) {
      streak += 1;

      record = Math.max(record, streak);

      hasBouncedBack ||= jokerPeriods.has(addDays(period, -periodDays));
    } else if (streak > 0 && jokersLeft > 0) {
      jokersLeft -= 1;

      jokerPeriods.add(period);
    } else {
      streak = 0;
    }
  }

  return { streak, record, jokersLeft, jokerPeriods, hasBouncedBack };
};

/**
 * The streak, its record and the jokers left in the month of the current period, which counts once
 * its target is reached. A limit counts it once it is over, and fails it as soon as it is passed.
 * A yearly goal and a challenge have none. `targets` go from oldest to newest.
 */
export const currentStreak = (goal: StreakGoal, today: string) => {
  if (goal.rhythm === 'yearly' || goal.endDate) {
    return null;
  }

  const { streak, record, jokersLeft } = replay(goal, STREAK_RULES[goal.rhythm], today);

  return { streak, record, jokersLeft };
};

/** Whether a target was ever reached right after a joker saved the streak, which a challenge never has. `targets` go from oldest to newest. */
export const hasBouncedBack = (goal: StreakGoal, today: string) =>
  goal.rhythm !== 'yearly' &&
  !goal.endDate &&
  replay(goal, STREAK_RULES[goal.rhythm], today).hasBouncedBack;

/** The days of the current week, from Monday to Sunday, for a daily goal only, not a challenge. `targets` go from oldest to newest. */
export const currentWeek = (goal: StreakGoal, today: string) => {
  if (goal.rhythm !== 'daily' || goal.endDate) {
    return null;
  }

  const { jokerPeriods } = replay(goal, STREAK_RULES.daily, today);
  const monday = mondayOf(today);

  return Array.from({ length: 7 }, (_, index) => {
    const day = addDays(monday, index);

    return {
      day,
      amount: goal.entries.find(entry => entry.day === day)?.amount ?? 0,
      target: targetOn(goal.targets, day),
      hasJoker: jokerPeriods.has(day),
    };
  });
};
