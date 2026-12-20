import { daysBetween } from './days-between';
import { amountsByPeriod, mondayOf, PERIOD_START, periodsBetween, type Rhythm } from './periods';
import { targetOn } from './progress';
import { addDays } from './season';
import { isReached } from './target';

interface Plan {
  rhythm: 'daily' | 'weekly';
  startDate: string;
  endDate: string;
  /** The target of the first day */
  amount: number;
  /** What each increase adds */
  step: number;
  every: 'day' | 'week' | 'month';
}

interface Period {
  /** The day itself, or the Monday of the week */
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

/**
 * Every target of a challenge, from oldest to newest: the first day's, then one per increase. With an
 * effort each week, an increase waits for the next Monday.
 */
export const challengeTargets = ({ rhythm, startDate, endDate, amount, step, every }: Plan) =>
  daysBetween(startDate, endDate)
    .map((_, index) => {
      const day = INCREASE_DAY[every](startDate, index);

      return {
        appliesFrom: rhythm === 'weekly' ? mondayOf(addDays(day, 6)) : day,
        target: amount + index * step,
      };
    })
    .filter(({ appliesFrom }) => appliesFrom <= endDate);

/** What a challenge asks for: its first and last targets, and the total of all its days or weeks. */
export const challengePreview = (plan: Plan) => {
  const targets = challengeTargets(plan);

  return {
    first: plan.amount,
    last: targetOn(targets, plan.endDate),
    total: periodsBetween(plan.rhythm, plan.startDate, plan.endDate).reduce(
      (total, day) => total + targetOn(targets, day),
      0,
    ),
  };
};

/**
 * The number of days or weeks of a challenge, the current one, and each one that has come, oldest
 * first. Null for another goal. The week of a late arrival counts while it runs, then only if it is done.
 * `targets` go from oldest to newest.
 */
export const currentChallenge = (
  {
    rhythm,
    startDate,
    endDate,
    targets,
    entries,
  }: {
    rhythm: Rhythm;
    startDate: string;
    endDate: string | null;
    targets: { appliesFrom: string; target: number }[];
    entries: { day: string; amount: number }[];
  },
  today: string,
) => {
  if (endDate === null || rhythm === 'yearly') {
    return null;
  }

  const amounts = amountsByPeriod({ rhythm, entries });
  const current = PERIOD_START[rhythm](today);

  const periods = periodsBetween(rhythm, PERIOD_START[rhythm](startDate), endDate)
    .map(day => ({ day, amount: amounts.get(day) ?? 0, target: targetOn(targets, day) }))
    .filter(period => period.day >= startDate || period.day === current || isReached(period));

  return {
    length: periods.length,
    current,
    periods: periods.filter(({ day }) => day <= today),
  };
};

/** The days or weeks of a goal, with the amount of the current one replaced by `amount`. */
export const withAmount = <T extends Period>(periods: T[], current: string, amount: number) =>
  periods.map(item => (item.day === current ? { ...item, amount } : item));

/** The days or weeks done, out of those that are over or done: the current one is never a miss. Rest days count in neither. */
export const challengeScore = ({ current, periods }: { current: string; periods: Period[] }) => ({
  done: periods.filter(period => isReached(period)).length,
  total: periods.filter(period => isReached(period) || (period.target > 0 && period.day < current))
    .length,
});
