import { addDays } from './season';

type Rhythm = 'daily' | 'weekly' | 'yearly';

interface Target {
  appliesFrom: string;
  target: number;
}

const mondayOf = (day: string) => addDays(day, -((new Date(day).getUTCDay() + 6) % 7));

const PERIOD_START: Record<Rhythm, (today: string) => string> = {
  daily: today => today,
  weekly: mondayOf,
  yearly: today => `${today.slice(0, 4)}-01-01`,
};

/** The target in force on `day`, or the first one before any applies. `targets` go from oldest to newest. */
export const targetOn = (targets: Target[], day: string) =>
  (targets.findLast(({ appliesFrom }) => appliesFrom <= day) ?? targets[0]).target;

/** The amount and the target of the current day, week or year. `targets` go from oldest to newest. */
export const currentProgress = (
  goal: {
    rhythm: Rhythm;
    targets: Target[];
    entries: { day: string; amount: number }[];
  },
  today: string,
) => {
  const start = PERIOD_START[goal.rhythm](today);

  return {
    amount: goal.entries
      .filter(entry => entry.day >= start)
      .reduce((total, entry) => total + entry.amount, 0),
    target: targetOn(goal.targets, today),
  };
};

/** The day, week or year that holds `day`, with its amount and the last target set for it. `targets` go from oldest to newest. */
export const periodOn = (goal: Parameters<typeof currentProgress>[0], day: string) => {
  const startOf = PERIOD_START[goal.rhythm];
  const period = startOf(day);

  return {
    period,
    amount: goal.entries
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
  const currentPeriod = startOf(today);

  const amounts = new Map<string, number>();

  for (const { day, amount } of goal.entries) {
    const period = startOf(day);

    amounts.set(period, (amounts.get(period) ?? 0) + amount);
  }

  let streak = 0;
  let record = 0;
  let jokersLeft = jokersPerMonth;
  let month = '';
  let hasBouncedBack = false;
  const jokerPeriods = new Set<string>();

  for (
    let period = startOf(goal.startDate);
    period <= currentPeriod;
    period = addDays(period, periodDays)
  ) {
    if (period.slice(0, 7) !== month) {
      month = period.slice(0, 7);

      jokersLeft = jokersPerMonth;
    }

    const lastDay = period === currentPeriod ? today : addDays(period, periodDays - 1);

    if ((amounts.get(period) ?? 0) >= targetOn(goal.targets, lastDay)) {
      streak += 1;

      record = Math.max(record, streak);

      hasBouncedBack ||= jokerPeriods.has(addDays(period, -periodDays));
    } else if (period !== currentPeriod) {
      if (streak > 0 && jokersLeft > 0) {
        jokersLeft -= 1;

        jokerPeriods.add(period);
      } else {
        streak = 0;
      }
    }
  }

  return { streak, record, jokersLeft, jokerPeriods, hasBouncedBack };
};

/**
 * The streak, its record and the jokers left in the month of the current period.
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
