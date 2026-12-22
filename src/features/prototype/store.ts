import { useState } from 'react';

import { lineFor } from '@/features/mascot/lib/lines';
import { limitMood, type Mood } from '@/features/mascot/lib/mood';

/**
 * PROTOTYPE, throwaway. Question: what should Chiche look like, and how should it navigate?
 * Three rounds of five versions of the whole app on `/prototype?variant=A..O`, on the same fake data, in memory.
 */
export type Rhythm = 'daily' | 'weekly' | 'yearly';

export interface Goal {
  id: string;
  title: string;
  /** One unit and several, such as « verre » and « verres » */
  one: string;
  many: string;
  kind: 'more' | 'less' | 'challenge';
  rhythm: Rhythm;
  target: number;
  /** The last 7 days, today last */
  days: number[];
  /** What was logged in the period before those 7 days */
  before: number;
  streak: number;
  record: number;
  jokers: number;
  isPrivate: boolean;
  group: { name: string; amount: number }[];
  challenge?: { day: number; length: number; done: number };
}

/** The 7 days that can be corrected, today last: today is Tuesday 10 March. */
export const DAYS = [
  { short: 'M', name: 'mercredi 4', number: 4 },
  { short: 'J', name: 'jeudi 5', number: 5 },
  { short: 'V', name: 'vendredi 6', number: 6 },
  { short: 'S', name: 'samedi 7', number: 7 },
  { short: 'D', name: 'dimanche 8', number: 8 },
  { short: 'L', name: 'lundi 9', number: 9 },
  { short: 'M', name: 'mardi 10', number: 10 },
];

export const TODAY = 6;

const base = { before: 0, isPrivate: false, group: [] };

const GOALS: Goal[] = [
  {
    ...base,
    id: 'eau',
    title: 'Boire de l’eau',
    one: 'verre',
    many: 'verres',
    kind: 'more',
    rhythm: 'daily',
    target: 6,
    days: [6, 7, 6, 3, 6, 6, 4],
    streak: 12,
    record: 19,
    jokers: 1,
  },
  {
    ...base,
    id: 'courir',
    title: 'Courir',
    one: 'sortie',
    many: 'sorties',
    kind: 'more',
    rhythm: 'weekly',
    target: 3,
    days: [1, 0, 0, 1, 0, 1, 0],
    streak: 5,
    record: 5,
    jokers: 1,
    group: [
      { name: 'Inès', amount: 3 },
      { name: 'Tom', amount: 0 },
    ],
  },
  {
    ...base,
    id: 'cafe',
    title: 'Moins de café',
    one: 'café',
    many: 'cafés',
    kind: 'less',
    rhythm: 'daily',
    target: 2,
    days: [2, 1, 2, 2, 3, 1, 1],
    streak: 8,
    record: 14,
    jokers: 1,
  },
  {
    ...base,
    id: 'pompes',
    title: 'Défi pompes',
    one: 'pompe',
    many: 'pompes',
    kind: 'challenge',
    rhythm: 'daily',
    target: 35,
    days: [22, 24, 26, 0, 30, 32, 0],
    streak: 0,
    record: 0,
    jokers: 0,
    challenge: { day: 14, length: 30, done: 12 },
  },
  {
    ...base,
    id: 'livres',
    title: 'Lire',
    one: 'livre',
    many: 'livres',
    kind: 'more',
    rhythm: 'yearly',
    target: 24,
    days: [0, 0, 1, 0, 0, 0, 0],
    before: 5,
    streak: 0,
    record: 0,
    jokers: 0,
    isPrivate: true,
  },
];

type Extra = [string, string, string, Goal['kind'], Rhythm, number, number];

/** More goals, to see how a version copes with 12 or 20 of them. */
const EXTRAS: Extra[] = [
  ['Appeler mes grands-parents', 'appel', 'appels', 'more', 'weekly', 1, 0],
  ['Méditer', 'séance', 'séances', 'more', 'daily', 1, 1],
  ['Pas plus de 3 h d’écran', 'heure', 'heures', 'less', 'daily', 3, 2],
  ['Yoga', 'séance', 'séances', 'more', 'weekly', 2, 1],
  ['Légumes', 'portion', 'portions', 'more', 'daily', 5, 3],
  ['Économiser', 'euro', 'euros', 'more', 'yearly', 1200, 340],
  ['Dormir avant minuit', 'nuit', 'nuits', 'more', 'weekly', 5, 2],
  ['Apprendre l’espagnol', 'leçon', 'leçons', 'more', 'daily', 2, 0],
  ['Moins de sucre', 'écart', 'écarts', 'less', 'weekly', 3, 4],
  ['Dessiner', 'croquis', 'croquis', 'more', 'daily', 1, 0],
  ['Vélo', 'trajet', 'trajets', 'more', 'weekly', 4, 4],
  ['Gainage', 'minute', 'minutes', 'more', 'daily', 3, 0],
  ['Ranger', 'pièce', 'pièces', 'more', 'weekly', 2, 0],
  ['Piano', 'morceau', 'morceaux', 'more', 'yearly', 10, 4],
  ['Écrire mon journal', 'page', 'pages', 'more', 'daily', 1, 1],
];

const POOL: Goal[] = [
  ...GOALS,
  ...EXTRAS.map(([title, one, many, kind, rhythm, target, amount], index) => ({
    ...base,
    id: `extra-${index}`,
    title,
    one,
    many,
    kind,
    rhythm,
    target,
    days:
      rhythm === 'daily'
        ? [target, target, 0, target, 1, target, amount]
        : [0, 0, 0, 0, 0, 0, amount],
    streak: rhythm === 'yearly' ? 0 : index + 1,
    record: rhythm === 'yearly' ? 0 : index + 4,
    jokers: 1,
  })),
];

export const EMOJIS = ['👏', '😂', '🔥'];

interface Event {
  id: number;
  name: string;
  text: string;
  when: string;
  counts: number[];
  mine: boolean[];
}

const EVENTS: Event[] = [
  {
    id: 1,
    name: 'Inès',
    text: 'a couru 3 fois cette semaine. On est mardi.',
    when: 'Il y a 2 h',
    counts: [2, 0, 1],
    mine: [false, false, false],
  },
  {
    id: 2,
    name: 'Tom',
    text: 'a craqué : 4 bières sur 2 permises',
    when: 'Hier',
    counts: [0, 3, 0],
    mine: [false, true, false],
  },
  {
    id: 3,
    name: 'Lou',
    text: 'se lance un défi : 21 jours sans sucre',
    when: 'Hier',
    counts: [1, 0, 0],
    mine: [false, false, false],
  },
  {
    id: 4,
    name: 'Inès',
    text: 'a débloqué le badge « Cent jours »',
    when: 'Dimanche',
    counts: [1, 0, 2],
    mine: [false, false, false],
  },
];

/** What each friend shows: their public goals, as done out of target. */
export const FRIENDS = [
  {
    name: 'Inès',
    goals: [
      { title: 'Courir', amount: 3, target: 3 },
      { title: 'Méditer', amount: 1, target: 1 },
    ],
  },
  {
    name: 'Tom',
    goals: [
      { title: 'Courir', amount: 0, target: 3 },
      { title: 'Moins de bière', amount: 4, target: 2 },
    ],
  },
  { name: 'Lou', goals: [{ title: 'Sans sucre', amount: 2, target: 21 }] },
];

export const BADGES = [
  { name: 'Chiche !', mark: '!', how: 'Crée un premier objectif.', isWon: true },
  { name: 'Premier pois', mark: '+1', how: 'Note un progrès, une fois.', isWon: true },
  { name: 'On est mardi', mark: 'MA', how: 'Note un lundi, puis le mardi.', isWon: true },
  { name: 'Une semaine pile', mark: '7', how: 'Tiens 7 jours de suite.', isWon: true },
  { name: 'Un mois sans excuse', mark: '30', how: 'Tiens 30 jours de suite.', isWon: false },
  { name: 'Cent jours', mark: '100', how: 'Tiens 100 jours de suite.', isWon: false },
  { name: 'À mi-chemin', mark: '½', how: 'Atteins la moitié d’un but annuel.', isWon: false },
  { name: 'Badge secret', mark: '?', how: 'Je ne dirai rien.', isWon: false },
];

/** The amount of the period that holds `day`. The week starts on Monday, day 5 of the 7. */
export const amountOf = (goal: Goal, day = TODAY) => {
  const sum = (from: number) =>
    goal.days.slice(from, day + 1).reduce((total, amount) => total + amount, 0);

  if (goal.rhythm === 'daily') {
    return goal.days[day];
  }

  return goal.rhythm === 'weekly' ? sum(day >= 5 ? 5 : 0) : goal.before + sum(0);
};

/** A limit is kept while it is not passed, the others once they are reached. */
export const isKept = (goal: Goal, day = TODAY) =>
  goal.kind === 'less'
    ? amountOf(goal, day) <= goal.target
    : amountOf(goal, day) >= (goal.kind === 'challenge' && day < TODAY ? 1 : goal.target);

/** Whether there is still something to do today. */
export const isTodo = (goal: Goal) =>
  goal.kind !== 'less' && goal.rhythm !== 'yearly' && !isKept(goal);

export const unitOf = (goal: Goal, amount: number) => (amount > 1 ? goal.many : goal.one);

const PERIOD = { daily: 'aujourd’hui', weekly: 'cette semaine', yearly: 'cette année' };
const EVERY = { daily: 'par jour', weekly: 'par semaine', yearly: 'par an' };

export const promiseOf = (goal: Goal) =>
  goal.challenge
    ? `${goal.target} ${goal.many} aujourd’hui, jour ${goal.challenge.day} sur ${goal.challenge.length}`
    : `${goal.kind === 'less' ? 'Au plus ' : ''}${goal.target} ${unitOf(goal, goal.target)} ${EVERY[goal.rhythm]}`;

/** What is left, in plain words. */
export const statusOf = (goal: Goal) => {
  const amount = amountOf(goal);
  const left = goal.target - amount;

  if (goal.kind === 'less') {
    if (left < 0) {
      return `${-left} de trop ${PERIOD[goal.rhythm]}`;
    }

    return left === 0 ? 'Limite atteinte. Stop.' : `Encore ${left} ${unitOf(goal, left)} permis`;
  }

  if (left <= 0) {
    return `C’est fait ${PERIOD[goal.rhythm]}`;
  }

  return `Encore ${left} ${unitOf(goal, left)} ${PERIOD[goal.rhythm]}`;
};

export const streakOf = (goal: Goal) => {
  if (goal.challenge) {
    return `${goal.challenge.done + (isKept(goal) ? 1 : 0)} jours réussis sur ${goal.challenge.day}`;
  }

  if (goal.rhythm === 'yearly') {
    return null;
  }

  const count = goal.streak + (goal.kind === 'more' && isKept(goal) ? 1 : 0);
  const word = goal.rhythm === 'weekly' ? 'semaine' : 'jour';

  return `${count} ${word}${count > 1 ? 's' : ''} de suite`;
};

/** The label of the main button: it always says what it logs. */
export const actionOf = (goal: Goal) => {
  if (goal.kind === 'challenge') {
    return `J’ai fait mes ${goal.target} ${goal.many}`;
  }

  return goal.kind === 'less' ? `Noter 1 ${goal.one}` : `+1 ${goal.one}`;
};

export interface Draft {
  title: string;
  kind: Goal['kind'];
  target: number;
  unit: string;
  rhythm: Rhythm;
  isPrivate: boolean;
  friends: string[];
}

export const EMPTY_DRAFT: Draft = {
  title: '',
  kind: 'more',
  target: 3,
  unit: 'fois',
  rhythm: 'weekly',
  isPrivate: false,
  friends: [],
};

export const IDEAS: Draft[] = [
  { ...EMPTY_DRAFT, title: 'Faire du yoga', unit: 'séances', target: 2 },
  { ...EMPTY_DRAFT, title: 'Moins d’écran', kind: 'less', unit: 'heures', rhythm: 'daily' },
  { ...EMPTY_DRAFT, title: 'Manger des fruits', unit: 'fruits', rhythm: 'daily' },
  { ...EMPTY_DRAFT, title: 'Voir des films', unit: 'films', rhythm: 'yearly', target: 20 },
];

/** The fake backend. It lives above the variants, so the data survives a switch. */
export const useGame = () => {
  const [goals, setGoals] = useState(GOALS);
  const [events, setEvents] = useState(EVENTS);
  const [lastLog, setLastLog] = useState<{ id: string; amount: number } | null>(null);
  const [mood, setMood] = useState<Mood>('mocking');
  const [turn, setTurn] = useState(0);

  const feel = (next: Mood) => {
    setMood(next);
    setTurn(current => current + 1);
  };

  const setDay = (id: string, day: number, amount: number) => {
    setGoals(items =>
      items.map(item =>
        item.id === id
          ? { ...item, days: item.days.map((old, i) => (i === day ? Math.max(amount, 0) : old)) }
          : item,
      ),
    );
  };

  const log = (goal: Goal) => {
    const amount = goal.kind === 'challenge' ? goal.target - amountOf(goal) : 1;
    const next = amountOf(goal) + amount;

    setDay(goal.id, TODAY, goal.days[TODAY] + amount);
    setLastLog({ id: goal.id, amount });
    feel(
      goal.kind === 'less'
        ? (limitMood({ direction: 'less', target: goal.target }, next) ?? 'mocking')
        : next >= goal.target
          ? 'proud'
          : 'surprised',
    );
  };

  const undo = () => {
    const goal = goals.find(item => item.id === lastLog?.id);

    if (goal && lastLog) {
      setDay(goal.id, TODAY, goal.days[TODAY] - lastLog.amount);
      setLastLog(null);
      feel('sulking');
    }
  };

  const react = (id: number, index: number) => {
    setEvents(items =>
      items.map(item =>
        item.id === id
          ? {
              ...item,
              mine: item.mine.map((isOn, i) => (i === index ? !isOn : isOn)),
              counts: item.counts.map((n, i) => (i === index ? n + (item.mine[i] ? -1 : 1) : n)),
            }
          : item,
      ),
    );
  };

  const create = (draft: Draft) => {
    const id = `new-${goals.length}`;
    const isChallenge = draft.kind === 'challenge';

    setGoals(items => [
      ...items,
      {
        ...base,
        id,
        title: draft.title.trim() || 'Ma promesse',
        one: draft.unit.replace(/(?<=..)s$/u, draft.unit === 'fois' ? 's' : ''),
        many: draft.unit,
        kind: draft.kind,
        rhythm: isChallenge ? 'daily' : draft.rhythm,
        target: draft.target,
        days: [0, 0, 0, 0, 0, 0, 0],
        streak: 0,
        record: 0,
        jokers: 2,
        isPrivate: draft.isPrivate,
        group: draft.friends.map(name => ({ name, amount: 0 })),
        challenge: isChallenge ? { day: 1, length: 30, done: 0 } : undefined,
      },
    ]);
    feel('mocking');

    return id;
  };

  const show = (count: number) => {
    setGoals(POOL.slice(0, count));
    setLastLog(null);
    setMood('mocking');
    setTurn(0);
  };

  return {
    goals,
    show,
    events,
    lastLog,
    mood,
    turn,
    line: lineFor(mood, turn),
    log,
    undo,
    setDay,
    react,
    create,
  };
};

export type Game = ReturnType<typeof useGame>;
