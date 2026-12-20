import { describe, expect, it } from 'vite-plus/test';

import { challengePreview, challengeScore, challengeTargets, currentChallenge } from './challenge';

const plan = {
  startDate: '2026-12-20',
  endDate: '2027-01-18',
  amount: 1,
  step: 1,
  every: 'day' as const,
};

describe(challengeTargets, () => {
  it('increases every day, over the new year', () => {
    const targets = challengeTargets(plan);

    expect(targets).toHaveLength(30);
    expect(targets[0]).toStrictEqual({ appliesFrom: '2026-12-20', target: 1 });
    expect(targets[12]).toStrictEqual({ appliesFrom: '2027-01-01', target: 13 });
    expect(targets.at(-1)).toStrictEqual({ appliesFrom: '2027-01-18', target: 30 });
  });

  it('increases every 7 days after the first day', () => {
    expect(
      challengeTargets({ ...plan, endDate: '2027-01-03', amount: 10, step: 5, every: 'week' }),
    ).toStrictEqual([
      { appliesFrom: '2026-12-20', target: 10 },
      { appliesFrom: '2026-12-27', target: 15 },
      { appliesFrom: '2027-01-03', target: 20 },
    ]);
  });

  it('increases on the same day of each month, or on the last day of a shorter one', () => {
    expect(
      challengeTargets({
        startDate: '2027-12-31',
        endDate: '2028-04-30',
        amount: 10,
        step: 2,
        every: 'month',
      }),
    ).toStrictEqual([
      { appliesFrom: '2027-12-31', target: 10 },
      { appliesFrom: '2028-01-31', target: 12 },
      { appliesFrom: '2028-02-29', target: 14 },
      { appliesFrom: '2028-03-31', target: 16 },
      { appliesFrom: '2028-04-30', target: 18 },
    ]);
  });
});

describe(challengePreview, () => {
  it('gives the first and the last target, and the total', () => {
    expect(challengePreview(plan)).toStrictEqual({ first: 1, last: 30, total: 465 });
  });

  it('counts each target for every day it applies to', () => {
    expect(
      challengePreview({
        startDate: '2027-03-01',
        endDate: '2027-03-10',
        amount: 10,
        step: 5,
        every: 'week',
      }),
    ).toStrictEqual({ first: 10, last: 15, total: 115 });
  });
});

const challenge = {
  startDate: '2026-12-30',
  endDate: '2027-01-05',
  targets: [
    { appliesFrom: '2026-12-30', target: 1 },
    { appliesFrom: '2026-12-31', target: 2 },
    { appliesFrom: '2027-01-01', target: 3 },
    { appliesFrom: '2027-01-02', target: 4 },
  ],
  entries: [
    { day: '2026-12-30', amount: 1 },
    { day: '2026-12-31', amount: 1 },
    { day: '2027-01-01', amount: 4 },
  ],
};

describe(currentChallenge, () => {
  it('gives its length and the days that have come, never a later target', () => {
    expect(currentChallenge(challenge, '2027-01-01')).toStrictEqual({
      length: 7,
      days: [
        { day: '2026-12-30', amount: 1, target: 1 },
        { day: '2026-12-31', amount: 1, target: 2 },
        { day: '2027-01-01', amount: 4, target: 3 },
      ],
    });
  });

  it('gives nothing for a goal without an end date', () => {
    expect(currentChallenge({ ...challenge, endDate: null }, '2027-01-01')).toBeNull();
  });
});

const scoreOn = (today: string) =>
  challengeScore(currentChallenge(challenge, today)?.days ?? [], today);

describe(challengeScore, () => {
  it('counts the days done, out of those that are over or done', () => {
    expect(scoreOn('2026-12-30')).toStrictEqual({ done: 1, total: 1 });
    expect(scoreOn('2027-01-01')).toStrictEqual({ done: 2, total: 3 });
  });

  it('leaves the current day out until it is done', () => {
    expect(scoreOn('2026-12-31')).toStrictEqual({ done: 1, total: 1 });
    expect(scoreOn('2027-01-02')).toStrictEqual({ done: 2, total: 3 });
    expect(scoreOn('2027-01-03')).toStrictEqual({ done: 2, total: 4 });
  });

  it('leaves the rest days out of both numbers', () => {
    const days = [
      { day: '2027-01-01', amount: 0, target: 0 },
      { day: '2027-01-02', amount: 3, target: 3 },
      { day: '2027-01-03', amount: 0, target: 2 },
      { day: '2027-01-04', amount: 0, target: 0 },
    ];

    expect(challengeScore(days, '2027-01-04')).toStrictEqual({ done: 1, total: 2 });
  });
});
