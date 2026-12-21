import { describe, expect, it } from 'vite-plus/test';

import { limitStreaks } from './limit-streaks';
import { currentStreak } from './progress';

const march = (day: number) => `2027-03-${String(day).padStart(2, '0')}`;

const limit = (amounts: Record<number, number>, target = 2) => ({
  rhythm: 'daily' as const,
  direction: 'less' as const,
  startDate: march(1),
  targets: [{ appliesFrom: march(1), target }],
  entries: Object.entries(amounts).map(([day, amount]) => ({ day: march(Number(day)), amount })),
});

describe(limitStreaks, () => {
  it('counts the days at most at the limit, once they are over', () => {
    expect(currentStreak(limit({}), march(1))?.streak).toBe(0);

    expect(currentStreak(limit({ 2: 2, 4: 1 }), march(4))).toStrictEqual({
      streak: 3,
      record: 3,
      jokersLeft: 2,
    });
  });

  it('fails the current day as soon as it is over the limit, with a joker while one is left', () => {
    expect(currentStreak(limit({ 3: 3 }), march(3))).toStrictEqual({
      streak: 2,
      record: 2,
      jokersLeft: 1,
    });

    expect(currentStreak(limit({ 2: 3, 3: 3, 4: 3 }), march(4))).toStrictEqual({
      streak: 0,
      record: 1,
      jokersLeft: 0,
    });
  });

  it('accepts a limit of 0', () => {
    expect(currentStreak(limit({ 2: 1 }, 0), march(3))).toStrictEqual({
      streak: 1,
      record: 1,
      jokersLeft: 1,
    });
  });

  it('counts a week without any entry once it is over', () => {
    const goal = { ...limit({}), rhythm: 'weekly' as const };

    expect(currentStreak(goal, '2027-03-07')?.streak).toBe(0);
    expect(currentStreak(goal, '2027-03-08')?.streak).toBe(1);
  });

  it('is known on both sides of the limit, whatever today’s amount is', () => {
    const streaks = {
      held: { streak: 2, record: 2, jokersLeft: 2 },
      over: { streak: 2, record: 2, jokersLeft: 1 },
    };

    expect(limitStreaks(limit({}), march(3))).toStrictEqual(streaks);
    expect(limitStreaks(limit({ 3: 9 }), march(3))).toStrictEqual(streaks);
    expect(limitStreaks({ ...limit({}), direction: 'more' }, march(3))).toBeNull();
  });
});
