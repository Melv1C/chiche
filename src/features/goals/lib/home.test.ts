import { describe, expect, it } from 'vite-plus/test';

import { levelOf, sectionOf } from './home';

const goal = {
  hasStarted: true,
  direction: 'more',
  rhythm: 'daily',
  target: 4,
} as const;

describe(sectionOf, () => {
  it('asks for the goals of the day and of the week until they are reached', () => {
    expect(sectionOf(goal, 3)).toBe('todo');

    expect(sectionOf({ ...goal, rhythm: 'weekly' }, 0)).toBe('todo');

    expect(sectionOf(goal, 4)).toBe('done');

    expect(sectionOf(goal, 6)).toBe('done');
  });

  it('never rushes a monthly or yearly goal, but shows when it is reached', () => {
    expect(sectionOf({ ...goal, rhythm: 'monthly' }, 0)).toBe('calm');

    expect(sectionOf({ ...goal, rhythm: 'yearly' }, 3)).toBe('calm');

    expect(sectionOf({ ...goal, rhythm: 'yearly' }, 4)).toBe('done');
  });

  it('keeps a limit, a rest day and a goal to come out of what is left to do', () => {
    expect(sectionOf({ ...goal, direction: 'less' }, 5)).toBe('calm');

    expect(sectionOf({ ...goal, target: 0 }, 0)).toBe('calm');

    expect(sectionOf({ ...goal, hasStarted: false }, 0)).toBe('calm');
  });
});

describe(levelOf, () => {
  it('fills up to the target', () => {
    expect(levelOf(goal, 1)).toBe(0.25);

    expect(levelOf(goal, 9)).toBe(1);

    expect(levelOf({ ...goal, target: 0 }, 0)).toBe(0);
  });

  it('starts full for a limit, and empties', () => {
    expect(levelOf({ ...goal, direction: 'less' }, 0)).toBe(1);

    expect(levelOf({ ...goal, direction: 'less' }, 1)).toBe(0.75);

    expect(levelOf({ ...goal, direction: 'less' }, 5)).toBe(0);

    expect(levelOf({ ...goal, direction: 'less', target: 0 }, 0)).toBe(1);

    expect(levelOf({ ...goal, direction: 'less', target: 0 }, 1)).toBe(0);
  });
});
