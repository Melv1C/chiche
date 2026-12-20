import { describe, expect, it } from 'vite-plus/test';

import { currentProgress, currentStreak, currentWeek, periodOn } from './progress';
import { currentShare } from './share';

const ENTRIES = [
  { day: '2027-01-01', amount: 10 },
  { day: '2027-03-07', amount: 4 },
  { day: '2027-03-08', amount: 2 },
  { day: '2027-03-14', amount: 1 },
];

const TARGETS = [{ appliesFrom: '2027-01-01', target: 3 }];

const march = (day: number) => `2027-03-${String(day).padStart(2, '0')}`;

const amountOn = (rhythm: 'daily' | 'weekly' | 'yearly', today: string) =>
  currentProgress({ rhythm, entries: ENTRIES, targets: TARGETS }, today).amount;

describe(currentProgress, () => {
  it('counts only today for a daily goal', () => {
    expect(amountOn('daily', '2027-03-14')).toBe(1);
    expect(amountOn('daily', '2027-03-15')).toBe(0);
  });

  it('counts from Monday to Sunday for a weekly goal', () => {
    expect(amountOn('weekly', '2027-03-14')).toBe(3);
    expect(amountOn('weekly', '2027-03-15')).toBe(0);
  });

  it('counts the whole year for a yearly goal, over the target', () => {
    expect(
      currentProgress({ rhythm: 'yearly', entries: ENTRIES, targets: TARGETS }, '2027-03-14'),
    ).toStrictEqual({ amount: 17, target: 3 });
  });

  it('uses the target in force today, never a future one', () => {
    const goal = {
      rhythm: 'weekly' as const,
      entries: [],
      targets: [
        { appliesFrom: '2027-03-03', target: 5 },
        { appliesFrom: '2027-03-10', target: 3 },
      ],
    };

    expect(currentProgress(goal, '2027-03-09').target).toBe(5);
    expect(currentProgress(goal, '2027-03-10').target).toBe(3);
  });

  it('announces the first target of a goal that has not started', () => {
    expect(
      currentProgress({ rhythm: 'daily', entries: [], targets: TARGETS }, '2026-12-19').target,
    ).toBe(3);
  });
});

describe('a shared total', () => {
  const mine = [
    { day: '2026-12-31', amount: 7 },
    { day: '2027-01-02', amount: 80 },
  ];

  const goal = {
    rhythm: 'yearly' as const,
    targets: [{ appliesFrom: '2026-06-01', target: 1000 }],
    entries: mine,
    groupEntries: [...mine, { day: '2026-12-30', amount: 500 }, { day: '2027-01-02', amount: 332 }],
  };

  it('adds up the entries of the whole group, from 0 each year', () => {
    expect(currentProgress(goal, '2027-01-02')).toStrictEqual({ amount: 412, target: 1000 });
    expect(periodOn(goal, '2026-12-31').amount).toBe(507);
    expect(currentProgress(goal, '2028-01-01').amount).toBe(0);
  });

  it('keeps apart the share of the owner, which no other goal has', () => {
    expect(currentShare(goal, '2027-01-02')).toBe(80);
    expect(currentShare({ ...goal, groupEntries: undefined }, '2027-01-02')).toBeNull();
  });
});

const daily = (reachedDays: number[]) => ({
  rhythm: 'daily' as const,
  startDate: march(1),
  targets: [{ appliesFrom: march(1), target: 2 }],
  entries: reachedDays.map(day => ({ day: march(day), amount: 2 })),
});

const weekly = (reachedDays: string[], startDate: string) => ({
  rhythm: 'weekly' as const,
  startDate,
  targets: [{ appliesFrom: startDate, target: 2 }],
  entries: reachedDays.map(day => ({ day, amount: 2 })),
});

describe(periodOn, () => {
  it('judges a past week against the last target set during it', () => {
    const goal = {
      rhythm: 'weekly' as const,
      entries: ENTRIES,
      targets: [
        { appliesFrom: '2027-02-01', target: 5 },
        { appliesFrom: '2027-03-06', target: 4 },
        { appliesFrom: '2027-03-08', target: 3 },
      ],
    };

    expect(periodOn(goal, '2027-03-02')).toStrictEqual({
      period: '2027-03-01',
      amount: 4,
      target: 4,
    });
  });
});

describe(currentStreak, () => {
  it('counts the periods that reached their target', () => {
    expect(currentStreak(daily([1, 2, 3]), march(3))).toStrictEqual({
      streak: 3,
      record: 3,
      jokersLeft: 2,
    });
  });

  it('never counts the current period as a miss', () => {
    expect(currentStreak(daily([1, 2]), march(3))).toStrictEqual({
      streak: 2,
      record: 2,
      jokersLeft: 2,
    });
  });

  it('saves a missed period with a joker, without adding to the streak', () => {
    expect(currentStreak(daily([1, 2, 4]), march(4))).toStrictEqual({
      streak: 3,
      record: 3,
      jokersLeft: 1,
    });
  });

  it('counts a period under its target as missed', () => {
    const goal = daily([1]);

    goal.entries.push({ day: march(2), amount: 1 });

    expect(currentStreak(goal, march(3))).toStrictEqual({ streak: 1, record: 1, jokersLeft: 1 });
  });

  it('loses the streak but keeps the record once the 2 jokers of a daily goal are used', () => {
    expect(currentStreak(daily([1, 2, 3, 7]), march(7))).toStrictEqual({
      streak: 1,
      record: 3,
      jokersLeft: 0,
    });
  });

  it('keeps the jokers when there is no streak to save', () => {
    expect(currentStreak(daily([]), march(10))).toStrictEqual({
      streak: 0,
      record: 0,
      jokersLeft: 2,
    });
  });

  it('gives a fresh set of jokers each month, without the unused ones', () => {
    expect(currentStreak(daily([29]), '2027-04-01')).toStrictEqual({
      streak: 1,
      record: 1,
      jokersLeft: 2,
    });

    expect(currentStreak(daily([31]), '2027-04-04')).toStrictEqual({
      streak: 0,
      record: 1,
      jokersLeft: 0,
    });
  });

  it('gives a weekly goal 1 joker, in the month of the Monday', () => {
    const goal = weekly(['2027-03-01'], '2027-03-01');

    expect(currentStreak(goal, '2027-03-14')).toStrictEqual({
      streak: 1,
      record: 1,
      jokersLeft: 1,
    });

    expect(currentStreak(goal, '2027-03-15')).toStrictEqual({
      streak: 1,
      record: 1,
      jokersLeft: 0,
    });

    expect(currentStreak(goal, '2027-04-04')).toStrictEqual({
      streak: 0,
      record: 1,
      jokersLeft: 0,
    });

    expect(currentStreak(goal, '2027-04-05')).toStrictEqual({
      streak: 0,
      record: 1,
      jokersLeft: 1,
    });
  });

  it('never counts a partial first week as a miss, but counts it when reached', () => {
    expect(currentStreak(weekly(['2027-03-08'], '2027-03-04'), '2027-03-08')).toStrictEqual({
      streak: 1,
      record: 1,
      jokersLeft: 1,
    });

    expect(currentStreak(weekly(['2027-03-07'], '2027-03-04'), '2027-03-08')).toStrictEqual({
      streak: 1,
      record: 1,
      jokersLeft: 1,
    });
  });

  it('judges each period against the target in force for it', () => {
    const goal = {
      ...weekly([], '2027-03-01'),
      targets: [
        { appliesFrom: '2027-03-01', target: 5 },
        { appliesFrom: '2027-03-10', target: 3 },
        { appliesFrom: '2027-03-18', target: 9 },
      ],
      entries: [
        { day: '2027-03-01', amount: 4 },
        { day: '2027-03-08', amount: 3 },
        { day: '2027-03-15', amount: 3 },
      ],
    };

    expect(currentStreak(goal, '2027-03-17')).toStrictEqual({
      streak: 2,
      record: 2,
      jokersLeft: 1,
    });
  });

  it('gives no streak to a yearly goal', () => {
    expect(currentStreak({ ...daily([1]), rhythm: 'yearly' }, march(2))).toBeNull();
  });
});

describe(currentWeek, () => {
  it('gives each day of the week its amount, its target and its joker', () => {
    const goal = {
      ...daily([9, 11]),
      targets: [
        { appliesFrom: march(1), target: 2 },
        { appliesFrom: march(11), target: 3 },
      ],
    };

    expect(currentWeek(goal, march(11))).toStrictEqual([
      { day: march(8), amount: 0, target: 2, hasJoker: false },
      { day: march(9), amount: 2, target: 2, hasJoker: false },
      { day: march(10), amount: 0, target: 2, hasJoker: true },
      { day: march(11), amount: 2, target: 3, hasJoker: false },
      { day: march(12), amount: 0, target: 3, hasJoker: false },
      { day: march(13), amount: 0, target: 3, hasJoker: false },
      { day: march(14), amount: 0, target: 3, hasJoker: false },
    ]);
  });
});

describe('a total between two dates', () => {
  const goal = {
    rhythm: 'yearly' as const,
    endDate: '2027-01-18',
    targets: [
      { appliesFrom: '2026-12-20', target: 200 },
      { appliesFrom: '2027-01-05', target: 100 },
    ],
    entries: [{ day: '2027-01-02', amount: 30 }],
    groupEntries: [
      { day: '2026-12-31', amount: 50 },
      { day: '2027-01-02', amount: 30 },
    ],
  };

  it('crosses the new year without starting again', () => {
    expect(currentProgress(goal, '2027-01-04')).toStrictEqual({ amount: 80, target: 200 });

    const whole = { period: '2026-12-20', amount: 80, target: 100 };

    expect(periodOn(goal, '2026-12-31')).toStrictEqual(whole);
    expect(periodOn(goal, '2027-01-18')).toStrictEqual(whole);
  });
});
