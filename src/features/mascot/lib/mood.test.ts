import { describe, expect, it } from 'vite-plus/test';

import { moodOn } from './mood';

const goal = (amount: number, rhythm: 'daily' | 'weekly' | 'yearly' = 'daily') => ({
  hasStarted: true,
  rhythm,
  amount,
  target: 3,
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
