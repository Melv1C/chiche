import { describe, expect, it } from 'vite-plus/test';

import { limitStreaks } from './limit-streaks';
import { currentProgress, currentStreak, periodOn } from './progress';

const monthly = (days: string[], startDate = '2027-01-01', target = 2) => ({
  rhythm: 'monthly' as const,
  startDate,
  targets: [{ appliesFrom: startDate, target }],
  entries: days.map(day => ({ day, amount: 2 })),
});

const limit = (days: string[], startDate = '2027-01-01') => ({
  ...monthly(days, startDate, 1),
  direction: 'less' as const,
});

const amountAfter = (lastEntry: string, today: string) =>
  currentProgress(monthly([lastEntry]), today).amount;

describe('the progress of a monthly goal', () => {
  it('starts again at zero on the 1st, whatever the length of the month', () => {
    expect(amountAfter('2028-01-31', '2028-01-31')).toBe(2);
    expect(amountAfter('2028-01-31', '2028-02-01')).toBe(0);
    expect(amountAfter('2028-02-01', '2028-02-29')).toBe(2);
    expect(amountAfter('2028-02-29', '2028-03-01')).toBe(0);
    expect(amountAfter('2028-04-30', '2028-05-01')).toBe(0);
  });

  it('gives a corrected day to its own month', () => {
    expect(periodOn(monthly(['2027-02-28', '2027-03-01']), '2027-02-26')).toStrictEqual({
      period: '2027-02-01',
      amount: 2,
      target: 2,
    });
  });
});

describe('the streak of a monthly goal', () => {
  it('counts the months in a row, of 28 to 31 days, the current one once it is reached', () => {
    const goal = monthly(['2027-01-31', '2027-02-28', '2027-03-01', '2027-04-30']);

    expect(currentStreak(goal, '2027-04-29')?.streak).toBe(4);

    expect(currentStreak(goal, '2027-05-31')).toStrictEqual({
      streak: 4,
      record: 4,
      jokersLeft: 1,
    });
  });

  it('has one joker for the whole year, then a new one in January', () => {
    const goal = monthly(['2027-01-05', '2027-03-05', '2027-12-05']);

    expect(currentStreak(goal, '2027-02-28')).toStrictEqual({
      streak: 1,
      record: 1,
      jokersLeft: 1,
    });

    expect(currentStreak(goal, '2027-03-05')).toStrictEqual({
      streak: 2,
      record: 2,
      jokersLeft: 0,
    });

    expect(currentStreak(goal, '2027-05-01')).toStrictEqual({
      streak: 0,
      record: 2,
      jokersLeft: 0,
    });

    expect(currentStreak(goal, '2028-01-01')).toStrictEqual({
      streak: 1,
      record: 2,
      jokersLeft: 1,
    });

    expect(currentStreak(goal, '2028-02-01')).toStrictEqual({
      streak: 1,
      record: 2,
      jokersLeft: 0,
    });
  });

  it('counts the month of a late start only if it is done', () => {
    expect(currentStreak(monthly([], '2027-01-20'), '2027-02-01')).toStrictEqual({
      streak: 0,
      record: 0,
      jokersLeft: 1,
    });

    expect(currentStreak(monthly(['2027-01-31'], '2027-01-20'), '2027-02-01')?.streak).toBe(1);
  });

  it('counts a month under a limit once it is over, that of a late start too', () => {
    expect(currentStreak(limit([], '2027-01-20'), '2027-01-31')?.streak).toBe(0);
    expect(currentStreak(limit([], '2027-01-20'), '2027-02-01')?.streak).toBe(1);

    expect(currentStreak(limit(['2027-01-25'], '2027-01-20'), '2027-02-01')).toStrictEqual({
      streak: 0,
      record: 0,
      jokersLeft: 1,
    });
  });

  it('fails a limit as soon as it is passed, unless the joker saves it', () => {
    expect(limitStreaks(limit([]), '2027-03-31')).toStrictEqual({
      held: { streak: 2, record: 2, jokersLeft: 1 },
      over: { streak: 2, record: 2, jokersLeft: 0 },
    });

    expect(currentStreak(limit(['2027-02-10', '2027-03-10']), '2027-03-10')?.streak).toBe(0);
  });
});
