import { describe, expect, it } from 'vite-plus/test';

import { daysBetween } from '@/features/goals/lib/days-between';

import { wrappedTexts } from './labels';
import { monthSummary } from './summary';

type Goal = Parameters<typeof monthSummary>[0][number];

const JANUARY = '2027-01-01';

const limitWith = (values: Partial<Goal>, target = 2) => ({
  title: 'Alcool',
  unit: 'verres',
  rhythm: 'daily' as const,
  direction: 'less' as const,
  startDate: '2026-12-01',
  endDate: null,
  droppedAt: null,
  targets: [
    { appliesFrom: '2026-12-01', target },
    { appliesFrom: '2027-01-01', target },
  ],
  entries: [],
  ...values,
});

const entriesOn = (days: string[], amount: number) => days.map(day => ({ day, amount }));

const reading = limitWith({
  title: 'Lire',
  unit: 'pages',
  direction: 'more',
  startDate: '2027-01-11',
  entries: entriesOn(['2027-01-11', '2027-01-12'], 2),
});

const textsOf = (goals: Goal[]) => {
  const summary = monthSummary(goals, JANUARY);

  return summary && wrappedTexts({ name: 'Camille', month: JANUARY, ...summary }, false);
};

describe('the score of a limit', () => {
  it('counts the days at most at the limit, 0 included', () => {
    const entries = [
      ...entriesOn(['2027-01-05'], 2),
      ...entriesOn(['2027-01-06', '2027-01-07', '2027-02-01'], 3),
    ];

    expect(textsOf([limitWith({ entries })])?.goals).toStrictEqual([
      { title: 'Alcool', score: '29 jours sur 31' },
    ]);

    expect(textsOf([limitWith({ entries }, 0)])?.goals[0].score).toBe('28 jours sur 31');
  });

  it('counts the weeks at most at the limit, with the other goals in the same order', () => {
    const weekly = limitWith({
      rhythm: 'weekly',
      entries: entriesOn(['2026-12-28', '2027-01-03'], 2),
    });

    expect(textsOf([reading, weekly])?.goals).toStrictEqual([
      { title: 'Alcool', score: '4 semaines sur 5' },
      { title: 'Lire', score: '2 jours sur 21' },
    ]);
  });

  it('leaves out what comes before its start, and the week of its start unless it is held', () => {
    const daily = limitWith({ startDate: '2027-01-31' });
    const weekly = limitWith({ rhythm: 'weekly', startDate: '2027-01-14' });
    const passed = { ...weekly, entries: entriesOn(['2027-01-15'], 3) };

    expect(
      [daily, weekly, passed].map(limit => monthSummary([limit], JANUARY)?.goals[0].score),
    ).toStrictEqual([
      { done: 1, total: 1 },
      { done: 3, total: 3 },
      { done: 2, total: 2 },
    ]);
  });

  it('gives what was logged in the month for the year, last and without a plus sign', () => {
    const yearly = limitWith({
      title: 'Fast-food',
      unit: 'fast-foods',
      rhythm: 'yearly',
      entries: entriesOn(['2026-12-31', '2027-01-02', '2027-01-31', '2027-02-01'], 1),
    });

    expect(textsOf([yearly, reading])?.goals).toStrictEqual([
      { title: 'Lire', score: '2 jours sur 21' },
      { title: 'Fast-food', score: '2 fast-foods ce mois-ci' },
    ]);
  });
});

describe('the score of a monthly goal', () => {
  const outings = limitWith({
    title: 'Sortir',
    unit: 'sorties',
    direction: 'more',
    rhythm: 'monthly',
    targets: [{ appliesFrom: '2027-01-01', target: 4 }],
    entries: entriesOn(['2026-12-31', '2027-01-01', '2027-01-15', '2027-01-31', '2027-02-01'], 1),
  });

  const restaurants = limitWith({
    title: 'Resto',
    unit: 'restos',
    rhythm: 'monthly',
    entries: entriesOn(['2027-01-31', '2027-02-01'], 1),
  });

  it('gives the amount of the month, ranked by its percentage, or as held or not', () => {
    const half = limitWith({ entries: entriesOn(daysBetween('2027-01-01', '2027-01-15'), 3) });
    const passed = { ...restaurants, entries: entriesOn(['2027-01-31'], 3) };

    expect(textsOf([half, outings, restaurants])?.goals).toStrictEqual([
      { title: 'Resto', score: '1 restos, 2 au plus' },
      { title: 'Sortir', score: '3 sur 4 sorties' },
      { title: 'Alcool', score: '16 jours sur 31' },
    ]);

    expect(textsOf([passed, half, outings])?.goals.map(({ title }) => title)).toStrictEqual([
      'Sortir',
      'Alcool',
      'Resto',
    ]);
  });

  it('counts 100 % at most', () => {
    const above = { ...outings, entries: entriesOn(['2027-01-02'], 9) };

    expect(textsOf([restaurants, above])?.goals.map(({ score }) => score)).toStrictEqual([
      '1 restos, 2 au plus',
      '9 sur 4 sorties',
    ]);
  });

  it('leaves out the month of a late start, unless it is done or held', () => {
    const startDate = '2027-01-20';
    const passed = { ...restaurants, startDate, entries: entriesOn(['2027-01-31'], 3) };

    expect(monthSummary([{ ...outings, startDate }, passed], JANUARY)?.goals).toStrictEqual([]);
    expect(monthSummary([{ ...restaurants, startDate }], JANUARY)?.goals).toHaveLength(1);
  });
});

describe('the big figure', () => {
  it('counts the active days of the other goals only, from their own start', () => {
    const limit = limitWith({ entries: entriesOn(['2027-01-20'], 1) });

    expect(monthSummary([limit, reading], JANUARY)?.days).toStrictEqual({
      direction: 'more',
      done: 2,
      total: 21,
    });
  });

  it('counts the days when no limit was passed, with limits only', () => {
    const daily = limitWith({ entries: entriesOn(['2027-01-05'], 3) });

    const weekly = limitWith({
      rhythm: 'weekly',
      entries: entriesOn(['2027-01-12', '2027-01-15', '2027-02-01'], 2),
    });

    const texts = textsOf([daily, weekly]);

    expect(texts?.count).toBe('27');
    expect(texts?.alt).toContain('27 jours tenus sur 31.');
  });

  it('counts the days before and after a yearly limit was passed, whatever comes later', () => {
    const yearly = limitWith({
      rhythm: 'yearly',
      startDate: '2027-01-03',
      targets: [
        { appliesFrom: '2027-01-03', target: 2 },
        { appliesFrom: '2027-02-05', target: 9 },
      ],
      entries: entriesOn(['2027-01-10', '2027-01-20', '2027-02-02'], 2),
    });

    expect(monthSummary([yearly], JANUARY)?.days).toStrictEqual({
      direction: 'less',
      done: 17,
      total: 29,
    });
  });

  it('is not mocked without a slip', () => {
    expect(textsOf([limitWith({})])?.alt).toBe(
      'Camille, bilan de janvier 2027. 31 jours tenus sur 31. Pas un écart. Je cherche encore la faille. Meilleure série : 62 jours de suite. Alcool : 31 jours sur 31.',
    );
  });
});

describe('the best streak of a limit', () => {
  it('counts the held days up to one of the month, whatever comes after', () => {
    const slips = [...daysBetween('2027-01-01', '2027-01-25'), '2027-02-01', '2027-02-02'];

    const goal = limitWith({ entries: entriesOn(slips, 3) });

    expect(monthSummary([goal], JANUARY)?.streak).toStrictEqual({ rhythm: 'daily', length: 6 });
  });

  it('prefers 1 month to 4 weeks', () => {
    const startDate = '2027-01-01';
    const weekly = limitWith({ rhythm: 'weekly', startDate: '2027-01-04' });
    const monthly = limitWith({ rhythm: 'monthly', startDate });

    expect(monthSummary([weekly, monthly], JANUARY)?.streak).toStrictEqual({
      rhythm: 'monthly',
      length: 1,
    });
  });

  it('counts the held weeks', () => {
    const goal = limitWith({ rhythm: 'weekly', startDate: '2027-01-04' });

    expect(monthSummary([goal], JANUARY)?.streak).toStrictEqual({ rhythm: 'weekly', length: 4 });
  });
});
