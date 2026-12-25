import { describe, expect, it } from 'vite-plus/test';

import { randomTargets } from './random-targets';

const cycle = (values: number[]) => {
  let turn = -1;

  return () => {
    turn += 1;

    return values[turn % values.length];
  };
};

describe(randomTargets, () => {
  const draw = {
    rhythm: 'daily' as const,
    startDate: '2026-12-29',
    endDate: '2027-01-04',
    min: 5,
    max: 8,
    restEvery: 0,
  };

  it('draws a whole number for each day, from the minimum to the maximum', () => {
    expect(randomTargets(draw, cycle([0, 0.25, 0.5, 0.999]))).toStrictEqual([
      { appliesFrom: '2026-12-29', target: 5 },
      { appliesFrom: '2026-12-30', target: 6 },
      { appliesFrom: '2026-12-31', target: 7 },
      { appliesFrom: '2027-01-01', target: 8 },
      { appliesFrom: '2027-01-02', target: 5 },
      { appliesFrom: '2027-01-03', target: 6 },
      { appliesFrom: '2027-01-04', target: 7 },
    ]);
  });

  it('draws one target a week for an effort each week', () => {
    expect(
      randomTargets(
        { ...draw, rhythm: 'weekly', startDate: '2026-12-28', endDate: '2027-01-17' },
        cycle([0, 0.25, 0.999]),
      ),
    ).toStrictEqual([
      { appliesFrom: '2026-12-28', target: 5 },
      { appliesFrom: '2027-01-04', target: 6 },
      { appliesFrom: '2027-01-11', target: 8 },
    ]);
  });

  it.each([
    { restEvery: 4, rests: [1, 1, 1, 1, 1, 1, 1, 0] },
    { restEvery: 5, rests: [1, 1, 1, 1, 1, 1] },
    { restEvery: 7, rests: [1, 1, 1, 1, 0] },
  ])('rests one day in every $restEvery, wherever the draw puts it', ({ restEvery, rests }) => {
    const targets = randomTargets(
      { ...draw, endDate: '2027-01-27', restEvery },
      cycle([0, 0.999, 0.4, 0.8, 0.6, 0.2]),
    ).map(({ target }) => target);

    const runs = rests.map((_, index) => targets.slice(index * restEvery, (index + 1) * restEvery));
    const efforts = targets.filter(target => target > 0);

    expect(targets).toHaveLength(30);
    expect(runs.map(run => run.filter(target => target === 0).length)).toStrictEqual(rests);
    expect(Math.min(...efforts)).toBeGreaterThanOrEqual(5);
    expect(Math.max(...efforts)).toBeLessThanOrEqual(8);
  });
});
