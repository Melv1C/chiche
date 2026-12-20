import { targetOn } from './progress';
import { addDays } from './season';

interface Plan {
  startDate: string;
  endDate: string;
  /** The target of the first day */
  amount: number;
  /** What each increase adds */
  step: number;
  every: 'day' | 'week' | 'month';
}

interface Day {
  day: string;
  amount: number;
  target: number;
}

/** The same day `count` months later, or the last day of a shorter month. */
export const addMonths = (day: string, count: number) => {
  const [year, month, date] = day.split('-').map(Number);
  const lastDate = new Date(Date.UTC(year, month + count, 0)).getUTCDate();

  return new Date(Date.UTC(year, month - 1 + count, Math.min(date, lastDate)))
    .toISOString()
    .slice(0, 10);
};

const INCREASE_DAY: Record<Plan['every'], (startDate: string, index: number) => string> = {
  day: addDays,
  week: (startDate, index) => addDays(startDate, index * 7),
  month: addMonths,
};

const daysBetween = (first: string, last: string) =>
  Array.from({ length: (Date.parse(last) - Date.parse(first)) / 86_400_000 + 1 }, (_, index) =>
    addDays(first, index),
  );

/** Every target of a challenge, from oldest to newest: the first day's, then one per increase. */
export const challengeTargets = ({ startDate, endDate, amount, step, every }: Plan) =>
  daysBetween(startDate, endDate)
    .map((_, index) => ({
      appliesFrom: INCREASE_DAY[every](startDate, index),
      target: amount + index * step,
    }))
    .filter(({ appliesFrom }) => appliesFrom <= endDate);

/** What a challenge asks for: its first and last targets, and the total of all its days. */
export const challengePreview = (plan: Plan) => {
  const targets = challengeTargets(plan);

  return {
    first: plan.amount,
    last: targetOn(targets, plan.endDate),
    total: daysBetween(plan.startDate, plan.endDate).reduce(
      (total, day) => total + targetOn(targets, day),
      0,
    ),
  };
};

/**
 * The number of days of a challenge, and each day that has come, oldest first. Null for another goal.
 * `targets` go from oldest to newest.
 */
export const currentChallenge = (
  {
    startDate,
    endDate,
    targets,
    entries,
  }: {
    startDate: string;
    endDate: string | null;
    targets: { appliesFrom: string; target: number }[];
    entries: { day: string; amount: number }[];
  },
  today: string,
) => {
  if (endDate === null) {
    return null;
  }

  const amounts = new Map(entries.map(({ day, amount }) => [day, amount]));
  const days = daysBetween(startDate, endDate);

  return {
    length: days.length,
    days: days
      .filter(day => day <= today)
      .map(day => ({ day, amount: amounts.get(day) ?? 0, target: targetOn(targets, day) })),
  };
};

/** The days of a goal, with today's amount replaced by `amount`. */
export const withAmount = <T extends Day>(days: T[], today: string, amount: number) =>
  days.map(item => (item.day === today ? { ...item, amount } : item));

/** The days done, out of those that are over or done: the current day is never a miss. */
export const challengeScore = (days: Day[], today: string) => {
  const isDone = ({ amount, target }: Day) => amount >= target;

  return {
    done: days.filter(day => isDone(day)).length,
    total: days.filter(day => isDone(day) || day.day < today).length,
  };
};
