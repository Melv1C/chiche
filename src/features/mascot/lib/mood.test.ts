import { describe, expect, it } from 'vite-plus/test';

import type { Rhythm } from '@/features/goals/lib/periods';

import { limitMood, moodOn } from './mood';

const goal = (amount: number, rhythm: Rhythm = 'daily') => ({
  hasStarted: true,
  rhythm,
  amount,
  target: 3,
});

const limit = (amount: number, target = 3) => ({
  ...goal(amount),
  direction: 'less' as const,
  target,
});

describe(moodOn, () => {
  it('sulks when nothing is logged', () => {
    expect(moodOn([goal(0), goal(0, 'weekly')])).toBe('sulking');
  });

  it('mocks when something is left to do', () => {
    expect(moodOn([goal(3), goal(0)])).toBe('mocking');
    expect(moodOn([goal(2, 'yearly')])).toBe('mocking');
  });

  it('is proud when every target is reached, yearly ones left out', () => {
    expect(moodOn([goal(3), goal(4, 'weekly'), goal(1, 'yearly')])).toBe('proud');
    expect(moodOn([goal(3, 'yearly')])).toBe('proud');
  });

  it('stays proud with a monthly goal to reach, and sulks at a monthly limit once passed', () => {
    expect(moodOn([goal(3), goal(1, 'monthly')])).toBe('proud');
    expect(moodOn([goal(1, 'monthly')])).toBe('mocking');
    expect(moodOn([goal(3), { ...limit(4), rhythm: 'monthly' }])).toBe('sulking');
  });

  it('ignores a rest day', () => {
    const rest = { ...goal(0), target: 0 };

    expect(moodOn([goal(3), rest])).toBe('proud');
    expect(moodOn([goal(0), rest])).toBe('sulking');
    expect(moodOn([rest])).toBe('mocking');
  });

  it('ignores the goals that have not started', () => {
    const nextYear = { ...goal(0), hasStarted: false };

    expect(moodOn([goal(3), nextYear])).toBe('proud');
    expect(moodOn([nextYear])).toBe('mocking');
  });
});

describe('the mood of a limit', () => {
  it('mocks under the limit, warns at it and sulks beyond', () => {
    expect([0, 2, 3, 4].map(amount => limitMood(limit(0), amount))).toStrictEqual([
      'mocking',
      'mocking',
      'warning',
      'sulking',
    ]);

    expect(limitMood(limit(0, 0), 0)).toBe('mocking');
    expect(limitMood(limit(0, 0), 1)).toBe('sulking');
    expect(limitMood({ direction: 'more', target: 3 }, 4)).toBeNull();
  });

  it('is proud on the home page only for the other goals, and sulks once a limit is passed', () => {
    expect(moodOn([limit(0)])).toBe('mocking');
    expect(moodOn([limit(3)])).toBe('mocking');
    expect(moodOn([goal(3), limit(3), limit(0, 0)])).toBe('proud');
    expect(moodOn([goal(0), limit(1)])).toBe('sulking');
    expect(moodOn([goal(3), limit(4)])).toBe('sulking');
  });
});
