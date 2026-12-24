import { describe, expect, it } from 'vite-plus/test';

import { earnedBadges } from './badges';

const badgesAfter = (days: string[]) =>
  earnedBadges(
    [
      {
        id: 'goal',
        rhythm: 'monthly',
        visibility: 'public',
        startDate: '2027-03-01',
        targets: [{ appliesFrom: '2027-03-01', target: 2 }],
        entries: days.map(day => ({ day, amount: 2 })),
      },
    ],
    '2027-12-31',
  ).map(({ badge }) => badge);

describe('the badges of a monthly goal', () => {
  it('gives only « Trois mois, sérieux ? » for months in a row, from 4 of them', () => {
    const months = ['2027-03-31', '2027-04-30', '2027-05-01', '2027-06-30'];

    expect(badgesAfter(months.slice(1))).toStrictEqual(['chiche', 'premier-pois']);
    expect(badgesAfter(months)).toStrictEqual(['chiche', 'premier-pois', 'cent-jours']);
  });

  it('gives « Pois sauteur » for the month after a joker', () => {
    expect(badgesAfter(['2027-03-02', '2027-05-02'])).toContain('pois-sauteur');
  });
});
