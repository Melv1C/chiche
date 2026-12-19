import { describe, expect, it } from 'vite-plus/test';

import { currentProgress } from './progress';

const ENTRIES = [
  { day: '2027-01-01', amount: 10 },
  { day: '2027-03-07', amount: 4 },
  { day: '2027-03-08', amount: 2 },
  { day: '2027-03-14', amount: 1 },
];

const amountOn = (rhythm: 'daily' | 'weekly' | 'yearly', today: string) =>
  currentProgress({ rhythm, entries: ENTRIES, targets: [{ target: 3 }] }, today).amount;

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
      currentProgress(
        { rhythm: 'yearly', entries: ENTRIES, targets: [{ target: 3 }] },
        '2027-03-14',
      ),
    ).toStrictEqual({ amount: 17, target: 3 });
  });
});
