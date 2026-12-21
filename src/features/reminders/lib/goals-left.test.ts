import { describe, expect, it } from 'vite-plus/test';

import { goalsLeft, isDue } from './goals-left';

const SATURDAY = '2026-12-19';
const SUNDAY = '2026-12-20';

const goal = (fields = {}) => ({
  rhythm: 'daily' as const,
  isShared: false,
  hasStarted: true,
  amount: 0,
  target: 1,
  ...fields,
});

const due = (now: string, lastSentOn: string | null = null) =>
  isDue({ time: '20:00', lastSentOn, now: new Date(now) });

describe(goalsLeft, () => {
  it('counts a daily goal whose target is not reached today', () => {
    expect(goalsLeft([goal(), goal({ amount: 2, target: 3 }), goal({ amount: 1 })], SATURDAY)).toBe(
      2,
    );
  });

  it('leaves out a rest day and a challenge that has not started', () => {
    expect(goalsLeft([goal({ target: 0 }), goal({ hasStarted: false })], SATURDAY)).toBe(0);
  });

  it('counts a weekly goal on Sunday only', () => {
    const weekly = [goal({ rhythm: 'weekly' }), goal({ rhythm: 'weekly', amount: 1 })];

    expect(goalsLeft(weekly, SATURDAY)).toBe(0);
    expect(goalsLeft(weekly, SUNDAY)).toBe(1);
  });

  it('counts a monthly goal on the last day of the month only', () => {
    const monthly = [goal({ rhythm: 'monthly' }), goal({ rhythm: 'monthly', amount: 1 })];

    expect(
      ['2027-02-28', '2028-02-29', '2027-04-30', '2027-12-31'].map(day => goalsLeft(monthly, day)),
    ).toStrictEqual([1, 1, 1, 1]);

    expect(
      ['2027-02-27', '2028-02-28', '2027-12-30', '2027-03-01'].map(day => goalsLeft(monthly, day)),
    ).toStrictEqual([0, 0, 0, 0]);
  });

  it('never counts a limit', () => {
    expect(goalsLeft([goal({ direction: 'less' })], SUNDAY)).toBe(0);
    expect(goalsLeft([goal({ direction: 'less', rhythm: 'monthly' })], '2027-01-31')).toBe(0);
  });

  it('never counts a yearly goal or a shared total', () => {
    expect(goalsLeft([goal({ rhythm: 'yearly' }), goal({ isShared: true })], SUNDAY)).toBe(0);
  });
});

describe(isDue, () => {
  it('waits for the time, Brussels time', () => {
    expect(due('2026-12-19T18:59:00Z')).toBe(false);
    expect(due('2026-07-19T17:59:00Z')).toBe(false);
    expect(due('2026-07-19T18:00:00Z')).toBe(true);
  });

  it('is still due when the server runs late, until midnight', () => {
    expect(due('2026-12-19T22:59:00Z')).toBe(true);
    expect(due('2026-12-19T23:00:00Z')).toBe(false);
  });

  it('is due once a day at most', () => {
    expect(due('2026-12-19T19:00:00Z', '2026-12-19')).toBe(false);
    expect(due('2026-12-19T19:00:00Z', '2026-12-18')).toBe(true);
  });
});
