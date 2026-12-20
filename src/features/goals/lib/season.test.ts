import { describe, expect, it } from 'vite-plus/test';

import { brusselsDay, seasonsOpenOn, startDateIn } from './season';

describe(brusselsDay, () => {
  it('changes day at midnight in Brussels, in winter and in summer', () => {
    expect(brusselsDay(new Date('2026-12-31T22:59:59Z'))).toBe('2026-12-31');
    expect(brusselsDay(new Date('2026-12-31T23:00:00Z'))).toBe('2027-01-01');
    expect(brusselsDay(new Date('2027-07-01T22:00:00Z'))).toBe('2027-07-02');
  });
});

describe(seasonsOpenOn, () => {
  it('opens next year in December only', () => {
    expect(seasonsOpenOn('2026-11-30')).toStrictEqual([2026]);
    expect(seasonsOpenOn('2026-12-01')).toStrictEqual([2026, 2027]);
    expect(seasonsOpenOn('2027-01-01')).toStrictEqual([2027]);
  });
});

describe(startDateIn, () => {
  it('starts today this year, and on 1 January next year', () => {
    expect(startDateIn(2026, '2026-12-19')).toBe('2026-12-19');
    expect(startDateIn(2027, '2026-12-19')).toBe('2027-01-01');
  });
});
