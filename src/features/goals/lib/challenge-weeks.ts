import { addMonths } from './challenge';
import { mondayOf } from './periods';
import { addDays } from './season';

/** The Mondays a challenge with an effort each week may start on: those of the year from `today`. */
export const nextMondays = (today: string) => {
  const first = mondayOf(addDays(today, 6));

  return Array.from({ length: 52 }, (_, index) => addDays(first, index * 7));
};

/** The Sundays such a challenge may end on: from 2 weeks after its first Monday, to one year. */
export const challengeSundays = (startDate: string) =>
  Array.from({ length: 51 }, (_, index) => addDays(startDate, 13 + index * 7)).filter(
    day => day < addMonths(startDate, 12),
  );
