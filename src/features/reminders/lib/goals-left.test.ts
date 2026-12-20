import { describe, expect, it } from 'vite-plus/test';

import { goalsLeft } from './goals-left';

const SATURDAY_EVENING = new Date('2026-12-19T19:00:00Z');
const SUNDAY_EVENING = new Date('2026-12-20T19:00:00Z');

const goal = (fields = {}) => ({
  rhythm: 'daily' as const,
  isShared: false,
  hasStarted: true,
  amount: 0,
  target: 1,
  ...fields,
});

const left = (goals: ReturnType<typeof goal>[], fields = {}) =>
  goalsLeft({ goals, time: '20:00', lastSentOn: null, now: SATURDAY_EVENING, ...fields });

describe(goalsLeft, () => {
  it('counts a daily goal whose target is not reached today', () => {
    expect(left([goal(), goal({ amount: 2, target: 3 }), goal({ amount: 1 })])).toBe(2);
  });

  it('leaves out a rest day and a challenge that has not started', () => {
    expect(left([goal({ target: 0 }), goal({ hasStarted: false })])).toBe(0);
  });

  it('counts a weekly goal on Sunday only', () => {
    const weekly = [goal({ rhythm: 'weekly' }), goal({ rhythm: 'weekly', amount: 1 })];

    expect(left(weekly)).toBe(0);
    expect(left(weekly, { now: SUNDAY_EVENING })).toBe(1);
  });

  it('never counts a yearly goal or a shared total', () => {
    expect(
      left([goal({ rhythm: 'yearly' }), goal({ isShared: true })], { now: SUNDAY_EVENING }),
    ).toBe(0);
  });

  it('waits for the time, Brussels time', () => {
    expect(left([goal()], { now: new Date('2026-12-19T18:59:00Z') })).toBe(0);
    expect(left([goal()], { now: new Date('2026-07-19T17:59:00Z') })).toBe(0);
    expect(left([goal()], { now: new Date('2026-07-19T18:00:00Z') })).toBe(1);
  });

  it('still reminds when the server runs late, until midnight', () => {
    expect(left([goal()], { now: new Date('2026-12-19T22:59:00Z') })).toBe(1);
    expect(left([goal()], { now: new Date('2026-12-19T23:00:00Z'), time: '20:00' })).toBe(0);
  });

  it('reminds once a day at most', () => {
    expect(left([goal()], { lastSentOn: '2026-12-19' })).toBe(0);
    expect(left([goal()], { lastSentOn: '2026-12-18' })).toBe(1);
  });
});
