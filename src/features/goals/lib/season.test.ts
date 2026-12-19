import { describe, expect, it } from 'vite-plus/test';

import { acceptsEntries, brusselsDay, editableDays, seasonsOpenOn, startDateIn } from './season';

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

describe(acceptsEntries, () => {
  it('takes entries from the start date to 31 December', () => {
    expect(acceptsEntries('2027-01-01', '2026-12-31')).toBe(false);
    expect(acceptsEntries('2027-01-01', '2027-01-01')).toBe(true);
    expect(acceptsEntries('2027-01-01', '2027-12-31')).toBe(true);
    expect(acceptsEntries('2027-01-01', '2028-01-01')).toBe(false);
  });
});

describe(editableDays, () => {
  it('goes from today back to the 7th day before, across a month and a clock change', () => {
    expect(editableDays('2027-01-01', '2027-04-02')).toStrictEqual([
      '2027-04-02',
      '2027-04-01',
      '2027-03-31',
      '2027-03-30',
      '2027-03-29',
      '2027-03-28',
      '2027-03-27',
      '2027-03-26',
    ]);
  });

  it('never goes before the start of the goal', () => {
    expect(editableDays('2027-04-01', '2027-04-02')).toStrictEqual(['2027-04-02', '2027-04-01']);
    expect(editableDays('2027-01-01', '2026-12-31')).toStrictEqual([]);
  });

  it('keeps only the days of the season once the goal has ended', () => {
    expect(editableDays('2026-02-01', '2027-01-06')).toStrictEqual(['2026-12-31', '2026-12-30']);
  });
});
