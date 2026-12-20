import { describe, expect, it } from 'vite-plus/test';

import { acceptsEntries, editableDays, waitsForChoice } from './goal-season';
import { currentProgress, currentStreak, periodOn } from './progress';

const goalFrom = (startDate: string, ...laterTargets: string[]) => ({
  startDate,
  targets: [startDate, ...laterTargets].map(appliesFrom => ({ appliesFrom })),
});

const KEPT = goalFrom('2026-02-01', '2027-01-01');

describe(acceptsEntries, () => {
  it('takes entries from the start date to 31 December', () => {
    const goal = goalFrom('2027-01-01');

    expect(acceptsEntries(goal, '2026-12-31')).toBe(false);
    expect(acceptsEntries(goal, '2027-01-01')).toBe(true);
    expect(acceptsEntries(goal, '2027-12-31')).toBe(true);
    expect(acceptsEntries(goal, '2028-01-01')).toBe(false);
  });

  it('takes the entries of a kept goal until the end of its new season', () => {
    expect(acceptsEntries(KEPT, '2027-01-01')).toBe(true);
    expect(acceptsEntries(KEPT, '2027-12-31')).toBe(true);
    expect(acceptsEntries(KEPT, '2028-01-01')).toBe(false);
  });
});

describe(waitsForChoice, () => {
  it('waits from 1 January, during the year after its season', () => {
    const goal = goalFrom('2026-02-01', '2026-06-01');

    expect(waitsForChoice(goal, '2026-12-31')).toBe(false);
    expect(waitsForChoice(goal, '2027-01-01')).toBe(true);
    expect(waitsForChoice(goal, '2027-12-31')).toBe(true);
    expect(waitsForChoice(goal, '2028-01-01')).toBe(false);
  });

  it('waits again a year after the goal was kept', () => {
    expect(waitsForChoice(KEPT, '2027-01-10')).toBe(false);
    expect(waitsForChoice(KEPT, '2028-01-01')).toBe(true);
  });

  it('never waits when the goal was created in December for the new year', () => {
    expect(waitsForChoice(goalFrom('2027-01-01'), '2026-12-31')).toBe(false);
    expect(waitsForChoice(goalFrom('2027-01-01'), '2027-01-01')).toBe(false);
  });
});

describe(editableDays, () => {
  it('goes from today back to the 7th day before, across a month and a clock change', () => {
    expect(editableDays(goalFrom('2027-01-01'), '2027-04-02')).toStrictEqual([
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
    expect(editableDays(goalFrom('2027-04-01'), '2027-04-02')).toStrictEqual([
      '2027-04-02',
      '2027-04-01',
    ]);

    expect(editableDays(goalFrom('2027-01-01'), '2026-12-31')).toStrictEqual([]);
  });

  it('goes back to December for a kept goal, and gives none while the goal waits', () => {
    expect(editableDays(KEPT, '2027-01-06').at(-1)).toBe('2026-12-30');
    expect(editableDays(goalFrom('2026-02-01'), '2027-01-06')).toStrictEqual([]);
  });
});

describe('a challenge', () => {
  const challenge = { ...goalFrom('2026-12-20', '2027-01-01'), endDate: '2027-01-18' };

  it('takes entries from its first to its last day, over the new year', () => {
    expect(acceptsEntries(challenge, '2026-12-19')).toBe(false);
    expect(acceptsEntries(challenge, '2027-01-18')).toBe(true);
    expect(acceptsEntries(challenge, '2027-01-19')).toBe(false);
  });

  it('never waits for a choice', () => {
    expect(waitsForChoice({ ...goalFrom('2026-12-20'), endDate: '2026-12-31' }, '2027-01-01')).toBe(
      false,
    );

    expect(waitsForChoice({ ...goalFrom('2026-12-20'), endDate: '2027-01-18' }, '2027-01-01')).toBe(
      false,
    );
  });

  it('stays editable within its days for 7 days after the last one', () => {
    expect(editableDays(challenge, '2027-01-23')).toStrictEqual([
      '2027-01-18',
      '2027-01-17',
      '2027-01-16',
    ]);

    expect(editableDays(challenge, '2027-01-25')).toStrictEqual(['2027-01-18']);
    expect(editableDays(challenge, '2027-01-26')).toStrictEqual([]);
    expect(editableDays(challenge, '2026-12-21')).toStrictEqual(['2026-12-21', '2026-12-20']);
    expect(editableDays(challenge, '2026-12-19')).toStrictEqual([]);
  });
});

describe('a kept goal', () => {
  it('starts a kept yearly goal again from 0, with its new target', () => {
    const goal = {
      rhythm: 'yearly' as const,
      entries: [
        { day: '2026-12-31', amount: 20 },
        { day: '2027-01-02', amount: 1 },
      ],
      targets: [
        { appliesFrom: '2026-03-01', target: 24 },
        { appliesFrom: '2027-01-01', target: 30 },
      ],
    };

    expect(currentProgress(goal, '2027-01-02')).toStrictEqual({ amount: 1, target: 30 });

    expect(periodOn(goal, '2026-12-31')).toStrictEqual({
      period: '2026-01-01',
      amount: 20,
      target: 24,
    });
  });

  it('continues the streak of a kept daily goal, and counts the days before the choice as missed', () => {
    const goal = {
      rhythm: 'daily' as const,
      startDate: '2026-12-28',
      targets: [
        { appliesFrom: '2026-12-28', target: 2 },
        { appliesFrom: '2027-01-01', target: 3 },
      ],
      entries: [
        { day: '2026-12-28', amount: 2 },
        { day: '2026-12-29', amount: 2 },
        { day: '2026-12-30', amount: 2 },
        { day: '2026-12-31', amount: 2 },
      ],
    };

    expect(currentStreak(goal, '2027-01-01')).toStrictEqual({
      streak: 4,
      record: 4,
      jokersLeft: 2,
    });

    expect(currentStreak(goal, '2027-01-10')).toStrictEqual({
      streak: 0,
      record: 4,
      jokersLeft: 0,
    });

    goal.entries.push({ day: '2027-01-01', amount: 3 });

    expect(currentStreak(goal, '2027-01-03')?.streak).toBe(5);
  });

  it('counts the entries of both years in the week that spans them', () => {
    const goal = {
      rhythm: 'weekly' as const,
      startDate: '2026-12-21',
      entries: [
        { day: '2026-12-21', amount: 2 },
        { day: '2026-12-31', amount: 2 },
        { day: '2027-01-02', amount: 1 },
      ],
      targets: [
        { appliesFrom: '2026-12-21', target: 2 },
        { appliesFrom: '2027-01-01', target: 3 },
      ],
    };

    expect(currentStreak(goal, '2027-01-04')).toStrictEqual({
      streak: 2,
      record: 2,
      jokersLeft: 1,
    });
  });
});
