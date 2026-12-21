import { daysBetween } from './days-between';
import { addDays } from './season';

export type Rhythm = 'daily' | 'weekly' | 'monthly' | 'yearly';

/** The Monday of the week that holds `day`. */
export const mondayOf = (day: string) => addDays(day, -((new Date(day).getUTCDay() + 6) % 7));

/** The first day of the day, week, month or year that holds a day. */
export const PERIOD_START: Record<Rhythm, (today: string) => string> = {
  daily: today => today,
  weekly: mondayOf,
  monthly: today => `${today.slice(0, 7)}-01`,
  yearly: today => `${today.slice(0, 4)}-01-01`,
};

const PERIOD_DAYS: Record<Rhythm, number> = { daily: 1, weekly: 7, monthly: 31, yearly: 366 };

/** The first day of the period after the one that starts on `period`. */
export const nextPeriod = (rhythm: Rhythm, period: string) =>
  PERIOD_START[rhythm](addDays(period, PERIOD_DAYS[rhythm]));

/** The first day of each day, week, month or year that starts from `first` to `last`, both included. */
export const periodsBetween = (rhythm: Rhythm, first: string, last: string) =>
  daysBetween(first, last).filter(day => PERIOD_START[rhythm](day) === day);

/** The total of each day, week, month or year, by its first day. */
export const amountsByPeriod = ({
  rhythm,
  entries,
}: {
  rhythm: Rhythm;
  entries: { day: string; amount: number }[];
}) => {
  const amounts = new Map<string, number>();

  for (const { day, amount } of entries) {
    const period = PERIOD_START[rhythm](day);

    amounts.set(period, (amounts.get(period) ?? 0) + amount);
  }

  return amounts;
};
