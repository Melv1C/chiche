import { describe, expect, it } from 'vite-plus/test';

import { daysBetween } from '@/features/goals/lib/days-between';

import { monthSummary } from './summary';

type Goal = Parameters<typeof monthSummary>[0][number];

const JANUARY = '2027-01-01';

const goalWith = (values: Partial<Goal>) => ({
  title: 'Lire',
  unit: 'pages',
  rhythm: 'daily' as const,
  startDate: '2027-01-01',
  endDate: null,
  droppedAt: null,
  targets: [{ appliesFrom: '2027-01-01', target: 2 }],
  entries: [],
  ...values,
});

const entriesOn = (days: string[], amount = 2) => days.map(day => ({ day, amount }));

const scoresOf = (goals: Goal[], month = JANUARY) =>
  monthSummary(goals, month)?.goals.map(({ score }) => score);

const droppedAt = (instant: string) => goalWith({ droppedAt: new Date(instant) });

const titlesOf = (goals: Goal[]) => monthSummary(goals, JANUARY)?.goals.map(({ title }) => title);

describe('the goals that count', () => {
  it('leaves out one that did not run in the month', () => {
    const next = goalWith({ startDate: '2027-02-01' });
    const over = goalWith({ startDate: '2026-12-01', endDate: '2026-12-31' });

    const notKept = goalWith({
      startDate: '2026-06-01',
      targets: [{ appliesFrom: '2026-06-01', target: 2 }],
    });

    expect(monthSummary([next, over, notKept], JANUARY)).toBeNull();
    expect(monthSummary([notKept], '2026-12-01')).not.toBeNull();
  });

  it('leaves out a limit', () => {
    const limit = goalWith({ direction: 'less', entries: entriesOn(['2027-01-05']) });

    expect(monthSummary([limit], JANUARY)).toBeNull();
    expect(monthSummary([goalWith({}), limit], JANUARY)?.active.done).toBe(0);
  });

  it('leaves out one dropped by the last day, in Brussels, and keeps one dropped later', () => {
    expect(monthSummary([droppedAt('2027-01-31T22:59:00Z')], JANUARY)).toBeNull();
    expect(monthSummary([droppedAt('2027-01-31T23:00:00Z')], JANUARY)).not.toBeNull();
  });
});

describe('the active days', () => {
  it('counts a day once, whatever its goals and amounts, and never one put back to 0', () => {
    const goals = [
      goalWith({ entries: entriesOn(['2027-01-05', '2027-01-06', '2027-02-01'], 1) }),
      goalWith({
        startDate: '2026-12-01',
        entries: [...entriesOn(['2026-12-31', '2027-01-05']), { day: '2027-01-07', amount: 0 }],
      }),
    ];

    expect(monthSummary(goals, JANUARY)).toMatchObject({ active: { done: 2, total: 31 } });
  });

  it('starts with the first goal when it started during the month', () => {
    const goals = [goalWith({ startDate: '2027-01-20' }), goalWith({ startDate: '2027-01-11' })];

    expect(monthSummary(goals, JANUARY)?.active).toStrictEqual({ done: 0, total: 21 });
  });
});

describe('the best streak', () => {
  it('may start before the month, and goes on through a joker', () => {
    const days = daysBetween('2026-12-29', '2027-01-06').filter(day => day !== '2027-01-03');

    const goal = goalWith({ startDate: '2026-12-01', entries: entriesOn(days) });

    expect(monthSummary([goal], JANUARY)?.streak).toStrictEqual({ rhythm: 'daily', length: 8 });
  });

  it('ignores a streak that only the month before or after reached', () => {
    const goal = goalWith({
      startDate: '2026-12-01',
      entries: entriesOn([
        ...daysBetween('2026-12-20', '2026-12-31'),
        '2027-01-20',
        ...daysBetween('2027-02-01', '2027-02-05'),
      ]),
    });

    expect(monthSummary([goal], JANUARY)?.streak?.length).toBe(1);
    expect(monthSummary([goalWith({ ...goal, entries: [] })], JANUARY)?.streak).toBeNull();
  });

  it('prefers 2 weeks to 5 days, and leaves challenges and yearly goals out', () => {
    const five = entriesOn(daysBetween('2027-01-11', '2027-01-15'));

    const daily = goalWith({ entries: five });
    const weekly = goalWith({ rhythm: 'weekly', entries: entriesOn(['2027-01-04', '2027-01-11']) });
    const challenge = goalWith({ endDate: '2027-01-31', entries: five });
    const yearly = goalWith({ rhythm: 'yearly', entries: five });

    expect(monthSummary([daily, weekly], JANUARY)?.streak).toStrictEqual({
      rhythm: 'weekly',
      length: 2,
    });

    expect(monthSummary([challenge, yearly], JANUARY)?.streak).toBeNull();
  });
});

describe('the score of a goal', () => {
  it('counts the days whose target of the time is reached, from its start', () => {
    const goal = goalWith({
      startDate: '2027-01-22',
      targets: [
        { appliesFrom: '2027-01-22', target: 1 },
        { appliesFrom: '2027-01-25', target: 3 },
      ],
      entries: entriesOn(['2027-01-22', '2027-01-25', '2027-02-01']),
    });

    expect(scoresOf([goal])).toStrictEqual([{ done: 1, total: 10 }]);
  });

  it('leaves out the rest days of a challenge and the days after its end', () => {
    const challenge = goalWith({
      startDate: '2026-12-30',
      endDate: '2027-01-05',
      targets: [2, 2, 2, 0, 2, 2, 2].map((target, index) => ({
        appliesFrom: daysBetween('2026-12-30', '2027-01-05')[index],
        target,
      })),
      entries: entriesOn(['2026-12-30', '2027-01-01', '2027-01-03']),
    });

    expect(scoresOf([challenge])).toStrictEqual([{ done: 2, total: 4 }]);
  });

  it('gives a week to the month of its Sunday', () => {
    const goal = goalWith({
      rhythm: 'weekly',
      startDate: '2026-12-01',
      entries: entriesOn(['2026-12-28', '2027-01-31', '2027-02-01']),
    });

    expect(scoresOf([goal])).toStrictEqual([{ done: 2, total: 5 }]);
    expect(scoresOf([goal], '2027-02-01')).toStrictEqual([{ done: 1, total: 4 }]);
  });

  it('counts the week of a start on another day than Monday only when it is done', () => {
    const goal = goalWith({ rhythm: 'weekly', startDate: '2027-01-14' });

    expect(scoresOf([goal])).toStrictEqual([{ done: 0, total: 2 }]);

    expect(scoresOf([{ ...goal, entries: entriesOn(['2027-01-15']) }])).toStrictEqual([
      { done: 1, total: 3 },
    ]);
  });

  it('gives what the user added in the month to a yearly goal', () => {
    const goal = goalWith({
      rhythm: 'yearly',
      startDate: '2026-12-01',
      entries: entriesOn(['2026-12-31', '2027-01-01', '2027-01-31', '2027-02-01'], 210),
    });

    expect(scoresOf([goal])).toStrictEqual([{ added: 420 }]);
  });
});

describe('the goals to show', () => {
  it('keeps three, the highest percentage first, then those without one', () => {
    const goals = [
      goalWith({ title: 'year', rhythm: 'yearly', entries: entriesOn(['2027-01-02']) }),
      goalWith({ title: 'none' }),
      goalWith({ title: 'month', entries: entriesOn(daysBetween('2027-01-01', '2027-01-20')) }),
      goalWith({
        title: 'late',
        startDate: '2027-01-30',
        entries: entriesOn(['2027-01-30', '2027-01-31']),
      }),
    ];

    expect(titlesOf(goals)).toStrictEqual(['late', 'month', 'none']);
    expect(titlesOf(goals.slice(0, 2))).toStrictEqual(['none', 'year']);
  });

  it('leaves out one with no day or week to count', () => {
    const goal = goalWith({ rhythm: 'weekly', startDate: '2027-01-30' });

    expect(monthSummary([goal], JANUARY)).toStrictEqual({
      active: { done: 0, total: 2 },
      streak: null,
      goals: [],
    });
  });
});
