import { periodsBetween } from './periods';

interface Draw {
  rhythm: 'daily' | 'weekly';
  startDate: string;
  endDate: string;
  min: number;
  max: number;
  restDays: 'no' | 'yes';
}

/**
 * A target drawn for each day or week of a challenge, from `min` to `max`, from oldest to newest. With rest
 * days, one day in four has a target of 0. `random` gives a number from 0 to 1, 1 excluded.
 */
export const randomTargets = (
  { rhythm, startDate, endDate, min, max, restDays }: Draw,
  random: () => number,
) => {
  const days = periodsBetween(rhythm, startDate, endDate);

  const shuffled =
    restDays === 'yes'
      ? days
          .map(day => ({ day, rank: random() }))
          .toSorted((a, b) => a.rank - b.rank)
          .map(({ day }) => day)
      : [];

  const rests = new Set(shuffled.slice(0, Math.round(days.length / 4)));

  return days.map(day => ({
    appliesFrom: day,
    target: rests.has(day) ? 0 : min + Math.floor(random() * (max - min + 1)),
  }));
};
