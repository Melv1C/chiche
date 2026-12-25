import { periodsBetween } from './periods';
import { addDays } from './season';

/** The rest days a challenge can have: none, or one in this many days. */
export const REST_INTERVALS = [0, 2, 3, 4, 5, 6, 7] as const;

interface Draw {
  rhythm: 'daily' | 'weekly';
  startDate: string;
  endDate: string;
  min: number;
  max: number;
  restEvery: number;
}

/**
 * A target drawn for each day or week of a challenge, from `min` to `max`, from oldest to newest. With rest
 * days, one day drawn in each run of `restEvery` days has a target of 0. A shorter last run may
 * have none. `random` gives a number from 0 to 1, 1 excluded.
 */
export const randomTargets = (
  { rhythm, startDate, endDate, min, max, restEvery }: Draw,
  random: () => number,
) => {
  const days = periodsBetween(rhythm, startDate, endDate);

  const rests = new Set(
    restEvery === 0
      ? []
      : days
          .filter((_, index) => index % restEvery === 0)
          .map(day => addDays(day, Math.floor(random() * restEvery))),
  );

  return days.map(day => ({
    appliesFrom: day,
    target: rests.has(day) ? 0 : min + Math.floor(random() * (max - min + 1)),
  }));
};
