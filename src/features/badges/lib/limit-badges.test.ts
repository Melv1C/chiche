import { describe, expect, it } from 'vite-plus/test';

import { addDays } from '@/features/goals/lib/season';

import { earnedBadges } from './badges';

type Goal = Parameters<typeof earnedBadges>[0][number];

const MONDAY = '2027-03-01';

const limitOf = ({ target = 2, ...values }: Partial<Goal> & { target?: number }) =>
  ({
    id: 'limit',
    rhythm: 'daily',
    direction: 'less',
    visibility: 'public',
    startDate: MONDAY,
    targets: [{ appliesFrom: values.startDate ?? MONDAY, target }],
    entries: [],
    ...values,
  }) satisfies Goal;

const badgesOf = (goals: Goal[], today: string) =>
  earnedBadges(goals, today).map(({ badge }) => badge);

const on = (day: string, amount: number) => [{ day, amount }];

describe('the badges of a limit', () => {
  it.each([
    { badge: 'une-semaine-pile', rhythm: 'daily' as const, eve: '2027-03-07', over: '2027-03-08' },
    {
      badge: 'un-mois-sans-excuse',
      rhythm: 'daily' as const,
      eve: '2027-03-30',
      over: '2027-03-31',
    },
    {
      badge: 'un-mois-sans-excuse',
      rhythm: 'weekly' as const,
      eve: '2027-03-28',
      over: '2027-03-29',
    },
    { badge: 'cent-jours', rhythm: 'daily' as const, eve: '2027-06-08', over: '2027-06-09' },
    { badge: 'cent-jours', rhythm: 'weekly' as const, eve: '2027-06-13', over: '2027-06-14' },
    { badge: 'cent-jours', rhythm: 'monthly' as const, eve: '2027-06-30', over: '2027-07-01' },
  ])('gives « $badge » for a $rhythm limit held until $eve', ({ badge, rhythm, eve, over }) => {
    const limit = limitOf({ target: 0, rhythm });

    expect(badgesOf([limit], eve)).not.toContain(badge);
    expect(badgesOf([limit], over)).toContain(badge);
  });

  it('gives « Pois sauteur » once the day after the joker is held', () => {
    const limit = limitOf({ target: 1, entries: on('2027-03-02', 2) });

    expect(badgesOf([limit], '2027-03-03')).not.toContain('pois-sauteur');
    expect(badgesOf([limit], '2027-03-04')).toContain('pois-sauteur');
  });

  it('counts no held day after the season of a limit that is not kept', () => {
    const startDate = '2027-12-26';
    const limit = limitOf({ startDate });

    const kept = limitOf({
      startDate,
      targets: [
        { appliesFrom: startDate, target: 2 },
        { appliesFrom: '2028-01-01', target: 2 },
      ],
    });

    expect(badgesOf([limit], '2028-02-01')).toStrictEqual(['chiche']);
    expect(badgesOf([kept], '2028-01-02')).toContain('une-semaine-pile');
  });

  it.each([
    {
      title: 'at the limit',
      startDate: '2027-07-01',
      amount: 2,
      badges: ['chiche', 'mission-accomplie'],
    },
    { title: 'over the limit', startDate: '2027-07-01', amount: 3, badges: ['chiche'] },
    { title: 'started too late', startDate: '2027-07-02', amount: 0, badges: ['chiche'] },
  ])('gives « Mission accomplie » for a year $title: $badges', ({ startDate, amount, badges }) => {
    const limit = limitOf({
      rhythm: 'yearly',
      startDate,
      entries: on('2027-08-01', amount),
    });

    expect(badgesOf([limit], '2027-12-31')).toStrictEqual(['chiche']);

    expect(badgesOf([limit], '2028-01-01')).toStrictEqual(badges);
  });

  it('gives no badge for the slips of a limit', () => {
    const limit = limitOf({
      startDate: '2027-02-01',
      target: 1,
      entries: Array.from({ length: 40 }, (_, index) => ({
        day: addDays('2027-02-01', index),
        amount: 2,
      })),
    });

    expect(badgesOf([limit, limit, limit], '2027-03-12')).toStrictEqual(['chiche']);
  });
});
