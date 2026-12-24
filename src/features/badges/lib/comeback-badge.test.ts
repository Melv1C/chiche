import { describe, expect, it } from 'vite-plus/test';

import { earnedBadges } from './badges';

type Goal = Parameters<typeof earnedBadges>[0][number];

describe('the badge for coming back', () => {
  it.each<{ title: string; day?: string; values?: Partial<Goal>; isEarned: boolean }>([
    { title: '14 empty days', day: '2027-03-16', isEarned: true },
    { title: '13 empty days', day: '2027-03-15', isEarned: false },
    { title: 'a weekly goal', values: { rhythm: 'weekly' }, isEarned: true },
    { title: 'a monthly goal', values: { rhythm: 'monthly' }, isEarned: false },
    { title: 'a yearly goal', values: { rhythm: 'yearly' }, isEarned: false },
    { title: 'a challenge', values: { endDate: '2027-04-30' }, isEarned: false },
    { title: 'a limit', values: { direction: 'less' }, isEarned: false },
  ])(
    'gives « Tiens, un revenant »: $title, $isEarned',
    ({ day = '2027-03-31', values, isEarned }) => {
      const goal: Goal = {
        id: 'goal',
        rhythm: 'daily',
        visibility: 'public',
        startDate: '2027-03-01',
        targets: [{ appliesFrom: '2027-03-01', target: 2 }],
        entries: [
          { day, amount: 1 },
          { day: '2027-03-08', amount: 0 },
          { day: '2027-03-01', amount: 1 },
        ],
        ...values,
      };

      const badges = earnedBadges([goal], '2027-04-01').map(({ badge }) => badge);

      expect(badges.includes('revenant')).toBe(isEarned);
    },
  );
});
