import { describe, expect, it } from 'vite-plus/test';

import { addDays } from '@/features/goals/lib/season';

import { BADGES, earnedBadges } from './badges';

type Goal = Parameters<typeof earnedBadges>[0][number];

const MONDAY = '2027-03-01';

const goal = ({ target = 2, ...values }: Partial<Goal> & { target?: number } = {}) =>
  ({
    id: 'goal',
    rhythm: 'daily',
    visibility: 'public',
    startDate: MONDAY,
    targets: [{ appliesFrom: values.startDate ?? MONDAY, target }],
    entries: [],
    ...values,
  }) satisfies Goal;

const KEPT = {
  startDate: '2026-03-01',
  targets: [
    { appliesFrom: '2026-03-01', target: 5 },
    { appliesFrom: '2027-01-01', target: 10 },
  ],
};

const badgesOf = (goals: Goal[], today = '2027-12-31') =>
  earnedBadges(goals, today).map(({ badge }) => badge);

const badgesFor = (values: Parameters<typeof goal>[0]) => badgesOf([goal(values)]);

const on = (day: string, amount = 1) => [{ day, amount }];

const reachedEvery = (step: number, count: number, skipped: number[] = []) =>
  Array.from({ length: count }, (_, index) => index)
    .filter(index => !skipped.includes(index))
    .map(index => ({ day: addDays(MONDAY, index * step), amount: 2 }));

const daysInARow = (count: number) => badgesFor({ entries: reachedEvery(1, count) });

const weeksInARow = (count: number) =>
  badgesFor({ rhythm: 'weekly', entries: reachedEvery(7, count) });

const afterYearly = (amount: number) =>
  badgesFor({ rhythm: 'yearly', target: 5, entries: on(MONDAY, amount) });

const keptYearly = (amount: number) =>
  badgesFor({
    ...KEPT,
    rhythm: 'yearly',
    entries: [...on('2026-12-31', amount), ...on('2027-01-01', 2)],
  });

describe(earnedBadges, () => {
  it('knows 13 badges, 3 of them secret', () => {
    expect(new Set(BADGES.map(({ id }) => id)).size).toBe(13);
    expect(BADGES.filter(({ isSecret }) => isSecret)).toHaveLength(3);
  });

  it('gives « Chiche ! » for a first goal', () => {
    expect(badgesOf([])).toStrictEqual([]);
    expect(badgesOf([goal()])).toStrictEqual(['chiche']);
  });

  it('gives « Premier pois » for a first entry, not for an emptied day', () => {
    expect(badgesFor({ entries: on(MONDAY, 0) })).not.toContain('premier-pois');
    expect(badgesFor({ entries: on(MONDAY) })).toContain('premier-pois');
  });

  it('gives « On est mardi » for a Monday and the Tuesday after it, on any goals', () => {
    const monday = goal({ entries: on(MONDAY) });
    const tuesday = goal({ entries: on('2027-03-02') });
    const nextTuesday = goal({ entries: on('2027-03-09') });

    expect(badgesOf([monday, nextTuesday])).not.toContain('on-est-mardi');
    expect(badgesFor({ entries: reachedEvery(1, 7, [0]) })).not.toContain('on-est-mardi');

    expect(
      earnedBadges([{ ...monday, id: 'monday' }, goal(), { ...tuesday, id: 'tuesday' }], MONDAY),
    ).toContainEqual({ badge: 'on-est-mardi', goalIds: ['tuesday', 'monday'] });
  });

  it('gives « Une semaine pile » for 7 days, even when the streak is over', () => {
    expect(daysInARow(6)).not.toContain('une-semaine-pile');
    expect(daysInARow(7)).toContain('une-semaine-pile');
    expect(weeksInARow(7)).not.toContain('une-semaine-pile');
  });

  it.each([
    { badge: 'un-mois-sans-excuse', days: 30, weeks: 4 },
    { badge: 'cent-jours', days: 100, weeks: 15 },
  ])('gives « $badge » for $days days or $weeks weeks', ({ badge, days, weeks }) => {
    expect(daysInARow(days - 1)).not.toContain(badge);
    expect(daysInARow(days)).toContain(badge);
    expect(weeksInARow(weeks - 1)).not.toContain(badge);
    expect(weeksInARow(weeks)).toContain(badge);
  });

  it.each([
    { startDate: '2027-02-01', day: '2027-02-21', survives: false },
    { startDate: '2027-02-01', day: '2027-02-22', survives: true },
    { startDate: '2027-02-01', day: '2027-02-28', survives: true },
    { startDate: '2027-02-01', day: '2027-03-01', survives: false },
    { startDate: '2027-02-02', day: '2027-02-28', survives: false },
    { startDate: '2028-01-01', day: '2028-02-22', survives: false },
    { startDate: '2028-01-01', day: '2028-02-29', survives: true },
  ])(
    'gives « Survivant de février » for $day on a goal of $startDate: $survives',
    ({ startDate, day, survives }) => {
      expect(badgesFor({ startDate, entries: on(day) }).includes('survivant-de-fevrier')).toBe(
        survives,
      );
    },
  );

  it('gives no streak badge for a challenge', () => {
    const badges = badgesFor({ endDate: '2027-04-30', entries: reachedEvery(1, 40, [20]) });

    expect(badges).toContain('premier-pois');
    expect(badges).not.toContain('une-semaine-pile');
    expect(badges).not.toContain('un-mois-sans-excuse');
    expect(badges).not.toContain('pois-sauteur');
  });

  it.each([
    { title: 'every day done, rest days left out', last: 3, today: '2027-03-04', isEarned: true },
    { title: 'a missed day', last: 1, today: '2027-03-05', isEarned: false },
    { title: 'rest days still to come', last: 3, today: '2027-03-03', isEarned: false },
  ])('gives « Défi relevé »: $title, $isEarned', ({ last, today, isEarned }) => {
    const challenge = goal({
      endDate: '2027-03-04',
      targets: [
        { appliesFrom: '2027-03-01', target: 2 },
        { appliesFrom: '2027-03-02', target: 0 },
        { appliesFrom: '2027-03-03', target: 3 },
        { appliesFrom: '2027-03-04', target: 0 },
      ],
      entries: [...on(MONDAY, 2), ...on('2027-03-03', last)],
    });

    expect(badgesOf([challenge], today).includes('defi-releve')).toBe(isEarned);
  });

  it.each([
    { label: 'missed nothing since their arrival', day: '2027-03-11', amount: 2, isEarned: true },
    { label: 'reached nothing', day: '2027-03-18', amount: 1, isEarned: false },
  ])(
    'gives « Défi relevé » to a late member who $label: $isEarned',
    ({ day, amount, isEarned }) => {
      const late = goal({
        rhythm: 'weekly',
        startDate: day,
        endDate: '2027-03-21',
        targets: [{ appliesFrom: MONDAY, target: 2 }],
        entries: on('2027-03-15', amount),
      });

      expect(badgesOf([late], '2027-03-22').includes('defi-releve')).toBe(isEarned);
    },
  );

  it('gives « À mi-chemin » and « Mission accomplie » for a yearly target only', () => {
    expect(afterYearly(2)).not.toContain('a-mi-chemin');
    expect(afterYearly(3)).toContain('a-mi-chemin');
    expect(afterYearly(4)).not.toContain('mission-accomplie');
    expect(afterYearly(5)).toContain('mission-accomplie');
    expect(daysInARow(1)).not.toContain('a-mi-chemin');
  });

  it('judges each year of a kept yearly goal on its own', () => {
    expect(keptYearly(2)).not.toContain('a-mi-chemin');
    expect(keptYearly(4)).toContain('a-mi-chemin');
    expect(keptYearly(4)).not.toContain('mission-accomplie');
    expect(keptYearly(5)).toContain('mission-accomplie');
  });

  it('gives the badges of a shared total to who added something that year', () => {
    const shared = {
      ...KEPT,
      rhythm: 'yearly' as const,
      groupEntries: [...on('2026-12-31', 5), ...on('2027-01-01', 5)],
    };

    const lastYear = badgesFor({ ...shared, entries: on('2026-12-31') });
    const thisYear = badgesFor({ ...shared, entries: on('2027-01-01') });

    expect(lastYear).toContain('mission-accomplie');
    expect(thisYear).toContain('a-mi-chemin');
    expect(thisYear).not.toContain('mission-accomplie');
    expect(badgesFor({ ...shared, entries: on('2027-01-01', 0) })).not.toContain('a-mi-chemin');
  });

  it('gives the badges of a shared total between two dates, but not the one of a challenge', () => {
    const total = {
      rhythm: 'yearly' as const,
      startDate: '2026-12-20',
      endDate: '2027-01-18',
      targets: [{ appliesFrom: '2026-12-20', target: 10 }],
      entries: on('2027-01-02', 5),
      groupEntries: [...on('2026-12-31', 5), ...on('2027-01-02', 5)],
    };

    expect(badgesFor(total)).toContain('mission-accomplie');
    expect(badgesFor(total)).not.toContain('defi-releve');
  });

  it('counts a kept goal in its new season', () => {
    expect(badgesFor({ ...KEPT, entries: on('2027-02-28') })).toContain('survivant-de-fevrier');

    const reached = goal({ ...KEPT, entries: on('2027-01-01', 10) });

    expect(badgesOf([reached, reached, reached], '2027-01-01')).toContain('rien-a-te-reprocher');
  });

  it.each([
    { title: 'the day after a joker', count: 3, skipped: [1], isEarned: true },
    { title: 'not yet after the joker', count: 2, skipped: [1], isEarned: false },
    { title: 'no streak to save', count: 3, skipped: [0], isEarned: false },
    { title: 'more misses than jokers', count: 5, skipped: [1, 2, 3], isEarned: false },
  ])('gives « Pois sauteur »: $title, $isEarned', ({ count, skipped, isEarned }) => {
    const badges = badgesFor({ entries: reachedEvery(1, count, skipped) });

    expect(badges.includes('pois-sauteur')).toBe(isEarned);
  });

  it('gives « Rien à te reprocher » for 3 goals at their target, yearly ones left out', () => {
    const reached = goal({ entries: on(MONDAY, 2) });
    const late = goal({ rhythm: 'weekly' });
    const yearly = goal({ rhythm: 'yearly' });
    const nextYear = goal({ startDate: '2028-01-01' });

    expect(badgesOf([reached, reached, reached, yearly, nextYear], MONDAY)).toContain(
      'rien-a-te-reprocher',
    );

    expect(badgesOf([reached, reached, yearly], MONDAY)).not.toContain('rien-a-te-reprocher');

    expect(badgesOf([reached, reached, reached, late], MONDAY)).not.toContain(
      'rien-a-te-reprocher',
    );
  });

  it('gives « C’est pas un buffet » for twice the target that a daily goal had that day', () => {
    const targets = [
      { appliesFrom: MONDAY, target: 2 },
      { appliesFrom: '2027-03-02', target: 5 },
    ];

    expect(badgesFor({ targets, entries: on(MONDAY, 4) })).toContain('pas-un-buffet');
    expect(badgesFor({ targets, entries: on('2027-03-02', 9) })).not.toContain('pas-un-buffet');
    expect(badgesFor({ rhythm: 'weekly', entries: on(MONDAY, 4) })).not.toContain('pas-un-buffet');
  });

  it('gives « Chiche ! » only for a limit', () => {
    const limit = { direction: 'less' as const, target: 1, entries: reachedEvery(1, 40) };

    expect(badgesFor(limit)).toStrictEqual(['chiche']);
    expect(badgesFor({ ...limit, rhythm: 'yearly' })).toStrictEqual(['chiche']);
  });

  it('gives no badge for a rest day', () => {
    const reached = goal({ entries: on(MONDAY, 2) });
    const rest = goal({ target: 0, endDate: '2027-03-30', entries: on(MONDAY, 0) });

    expect(badgesOf([rest], MONDAY)).toStrictEqual(['chiche']);
    expect(badgesOf([reached, reached, rest], MONDAY)).not.toContain('rien-a-te-reprocher');
    expect(badgesOf([reached, reached, reached, rest], MONDAY)).toContain('rien-a-te-reprocher');
  });

  it('records the goals that earned the badge, a private one first when several did together', () => {
    const entries = on(MONDAY, 2);
    const secret = goal({ id: 'secret', visibility: 'private', entries });

    const badges = earnedBadges(
      [secret, goal({ id: 'a' }), goal({ id: 'b', entries }), goal({ id: 'c', entries })],
      MONDAY,
    );

    const together = earnedBadges(
      [secret, goal({ id: 'b', entries }), goal({ id: 'c', entries })],
      MONDAY,
    );

    expect(badges).toContainEqual({ badge: 'premier-pois', goalIds: ['b'] });

    expect(together).toContainEqual({
      badge: 'rien-a-te-reprocher',
      goalIds: ['secret', 'c', 'b'],
    });
  });
});
