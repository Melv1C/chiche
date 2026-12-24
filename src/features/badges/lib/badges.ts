import { isPerfect } from '@/features/goals/lib/finished-challenge';
import { acceptsEntries } from '@/features/goals/lib/goal-season';
import { excessOf, type Direction } from '@/features/goals/lib/limit';
import type { Rhythm } from '@/features/goals/lib/periods';
import {
  currentProgress,
  currentStreak,
  hasBouncedBack,
  periodOn,
  targetOn,
} from '@/features/goals/lib/progress';
import { addDays, yearOf } from '@/features/goals/lib/season';
import { isReached } from '@/features/goals/lib/target';

interface Goal {
  id: string;
  rhythm: Rhythm;
  direction?: Direction;
  visibility: 'private' | 'public';
  startDate: string;
  endDate?: string | null;
  targets: { appliesFrom: string; target: number }[];
  entries: { day: string; amount: number }[];
  /** For a shared total, the entries of the whole group */
  groupEntries?: { day: string; amount: number }[];
}

interface Badge {
  id: string;
  name: string;
  /** The few characters drawn on the medal */
  mark: string;
  description: string;
  isSecret?: boolean;
  /** Whether a limit can earn it too. The others are for what the user does, never for a slip. */
  countsLimits?: boolean;
  /** The goal that meets the condition, or all those that do together, last one first. None for a badge that no goal earns. `goals` go from public to private. */
  earnedBy: (goals: Goal[], today: string, hasFriend: boolean) => Goal | Goal[] | undefined;
}

const loggedDays = (goal: Goal) =>
  goal.entries.filter(({ amount }) => amount > 0).map(({ day }) => day);

const hasMondayThenTuesday = (first: Goal, second: Goal) =>
  loggedDays(first).some(
    day => new Date(day).getUTCDay() === 1 && loggedDays(second).includes(addDays(day, 1)),
  );

const seasonEndOrToday = (goal: Goal, today: string) => {
  const [{ appliesFrom }] = goal.targets.slice(-1);
  const dayAfter = `${yearOf(appliesFrom) + 1}-01-01`;

  return goal.direction === 'less' && dayAfter < today ? dayAfter : today;
};

const hasStreak = (
  goal: Goal,
  today: string,
  { daily = Infinity, weekly = Infinity, monthly = Infinity },
) =>
  goal.rhythm !== 'yearly' &&
  (currentStreak(goal, seasonEndOrToday(goal, today))?.record ?? 0) >=
    { daily, weekly, monthly }[goal.rhythm];

const hasComeBack = (goal: Goal) =>
  (goal.rhythm === 'daily' || goal.rhythm === 'weekly') &&
  !goal.endDate &&
  loggedDays(goal)
    .toSorted()
    .some((day, index, days) => index > 0 && day > addDays(days[index - 1], 14));

const hasYearlyShare = (goal: Goal, share: number) =>
  goal.rhythm === 'yearly' &&
  [...new Set(loggedDays(goal).map(day => day.slice(0, 4)))].some(year => {
    const { amount, target } = periodOn(goal, `${year}-12-31`);

    return amount >= target * share;
  });

const hasHeldYear = (goal: Goal, today: string) =>
  goal.rhythm === 'yearly' &&
  goal.targets.some(({ appliesFrom }) => {
    const year = yearOf(appliesFrom);

    return (
      year < yearOf(today) &&
      goal.startDate <= `${year}-07-01` &&
      excessOf({ direction: 'less', ...periodOn(goal, `${year}-12-31`) }) === 0
    );
  });

const isLateFebruary = (day: string) =>
  day.slice(5, 7) === '02' && addDays(day, 7).slice(5, 7) === '03';

/** The badges, in the order of the badge page. Their names stay on the server: 4 of them are secret. */
export const BADGES: Badge[] = [
  {
    id: 'chiche',
    name: 'Chiche !',
    mark: '!',
    description: 'Crée un premier objectif. Promettre, c’est la partie facile.',
    countsLimits: true,
    earnedBy: goals => goals[0],
  },
  {
    id: 'premier-pois',
    name: 'C’est un début',
    mark: '+1',
    description: 'Note un progrès, une fois. Même toi, tu peux.',
    earnedBy: goals => goals.find(goal => loggedDays(goal).length > 0),
  },
  {
    id: 'on-est-mardi',
    name: 'Toujours là mardi',
    mark: 'MA',
    description: 'Note un progrès un lundi, puis le mardi. Oui, deux jours de suite.',
    earnedBy: goals =>
      goals
        .flatMap((goal, index) =>
          [goal, ...goals.slice(0, index)].map(other => [goal, other] as [Goal, Goal]),
        )
        .find(
          ([goal, other]) => hasMondayThenTuesday(goal, other) || hasMondayThenTuesday(other, goal),
        ),
  },
  {
    id: 'une-semaine-pile',
    name: 'Une semaine pile',
    mark: '7',
    description: 'Tiens 7 jours de suite.',
    countsLimits: true,
    earnedBy: (goals, today) => goals.find(goal => hasStreak(goal, today, { daily: 7 })),
  },
  {
    id: 'un-mois-sans-excuse',
    name: 'Un mois sans excuse',
    mark: '30',
    description: 'Tiens 30 jours ou 4 semaines de suite.',
    countsLimits: true,
    earnedBy: (goals, today) =>
      goals.find(goal => hasStreak(goal, today, { daily: 30, weekly: 4 })),
  },
  {
    id: 'cent-jours',
    name: 'Trois mois, sérieux ?',
    mark: '3M',
    description: 'Tiens 100 jours, 15 semaines ou 4 mois de suite. J’attends de voir.',
    countsLimits: true,
    earnedBy: (goals, today) =>
      goals.find(goal => hasStreak(goal, today, { daily: 100, weekly: 15, monthly: 4 })),
  },
  {
    id: 'survivant-de-fevrier',
    name: 'Survivant de février',
    mark: 'FÉV',
    description:
      'Commence un objectif au plus tard le 1er février, et note encore un progrès les 7 derniers jours du mois.',
    earnedBy: goals =>
      goals.find(goal =>
        loggedDays(goal).some(
          day => isLateFebruary(day) && goal.startDate <= `${day.slice(0, 4)}-02-01`,
        ),
      ),
  },
  {
    id: 'a-mi-chemin',
    name: 'À mi-chemin',
    mark: '½',
    description: 'Atteins la moitié d’un objectif annuel « au moins » ou d’un total commun.',
    earnedBy: goals => goals.find(goal => hasYearlyShare(goal, 0.5)),
  },
  {
    id: 'mission-accomplie',
    name: 'Mission accomplie',
    mark: 'OK',
    description:
      'Atteins un objectif annuel ou un total commun en entier, ou tiens toute l’année une limite commencée au plus tard le 1er juillet. Je demande à voir.',
    countsLimits: true,
    earnedBy: (goals, today) =>
      goals.find(goal =>
        goal.direction === 'less' ? hasHeldYear(goal, today) : hasYearlyShare(goal, 1),
      ),
  },
  {
    id: 'defi-releve',
    name: 'Défi relevé',
    mark: 'FIN',
    description:
      'Termine un défi sans rien manquer. Les jours de repos sont permis, je ne suis pas un monstre.',
    earnedBy: (goals, today) =>
      goals.find(goal => isPerfect({ ...goal, endDate: goal.endDate ?? null }, today)),
  },
  {
    id: 'premier-ami',
    name: 'Tu as des amis, toi ?',
    mark: '1+1',
    description: 'Ajoute un premier ami. Il fallait bien un témoin.',
    earnedBy: (_goals, _today, hasFriend) => (hasFriend ? [] : undefined),
  },
  {
    id: 'pois-sauteur',
    name: 'Pois sauteur',
    mark: '★',
    description: 'Un joker t’a sauvé, et tu as tenu ton objectif juste après.',
    isSecret: true,
    countsLimits: true,
    earnedBy: (goals, today) =>
      goals.find(goal => hasBouncedBack(goal, seasonEndOrToday(goal, today))),
  },
  {
    id: 'revenant',
    name: 'Tiens, un revenant',
    mark: 'BOU',
    description: 'Deux semaines sans rien noter, puis te revoilà. J’avais déjà loué ta place.',
    isSecret: true,
    earnedBy: goals => goals.find(goal => hasComeBack(goal)),
  },
  {
    id: 'rien-a-te-reprocher',
    name: 'Rien à te reprocher',
    mark: '0',
    description: 'Au moins 3 objectifs, tous atteints en même temps. C’est vexant.',
    isSecret: true,
    earnedBy: (goals, today) => {
      const current = goals.filter(
        goal =>
          goal.rhythm !== 'monthly' &&
          goal.rhythm !== 'yearly' &&
          acceptsEntries(goal, today) &&
          targetOn(goal.targets, today) > 0,
      );

      const areAllReached =
        current.length >= 3 && current.every(goal => isReached(currentProgress(goal, today)));

      return areAllReached ? current.toReversed() : undefined;
    },
  },
  {
    id: 'pas-un-buffet',
    name: 'C’est pas un buffet',
    mark: '×2',
    description: 'Deux fois ton objectif du jour, le même jour.',
    isSecret: true,
    earnedBy: goals =>
      goals.find(
        goal =>
          goal.rhythm === 'daily' &&
          goal.entries.some(({ day, amount }) =>
            isReached({ amount, target: 2 * targetOn(goal.targets, day) }),
          ),
      ),
  },
];

/**
 * The badges whose condition is met, each with the goals that earned it, if any did. When several
 * earn one together, the first is a private one if there is any: the badge must not tell friends about it.
 */
export const earnedBadges = (goals: Goal[], today: string, hasFriend = false) => {
  const publicFirst = goals.toSorted((a, b) => b.visibility.localeCompare(a.visibility));

  const toReach = publicFirst.filter(({ direction }) => direction !== 'less');

  return BADGES.flatMap(({ id, countsLimits, earnedBy }) => {
    const earners = earnedBy(countsLimits === true ? publicFirst : toReach, today, hasFriend);

    return earners ? [{ badge: id, goalIds: [earners].flat().map(goal => goal.id) }] : [];
  });
};
