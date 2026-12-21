import { scoreLabel, streakLabel } from '@/features/goals/lib/target-label';
import { lineForMonth } from '@/features/mascot/lib/lines';

import type { monthSummary } from './summary';

type Summary = NonNullable<ReturnType<typeof monthSummary>>;

const monthName = (month: string) =>
  new Date(month).toLocaleDateString('fr-BE', { month: 'long', timeZone: 'UTC' });

/** The wrapped of a month, such as « bilan de janvier » or « bilan d’avril ». */
export const wrappedName = (month: string) => {
  const name = monthName(month);

  return `bilan ${/^[ao]/u.test(name) ? 'd’' : 'de '}${name}`;
};

const daysLabel = ({ direction, done, total }: Summary['days']) => {
  const plural = done > 1 ? 's' : '';

  return `jour${plural} ${direction === 'less' ? 'tenu' : 'actif'}${plural} sur ${total}`;
};

/** The active or held days and what the mascot says about them, such as « 0 jour actif sur 30. Au moins, c’est régulier. » */
export const daysText = (days: Summary['days']) =>
  `${days.done} ${daysLabel(days)}. ${lineForMonth(days)}`;

const goalScore = ({ direction, rhythm, unit, score }: Summary['goals'][number]) => {
  if (score.amount !== undefined) {
    return direction === 'less'
      ? `${score.amount} ${unit}, ${score.target} au plus`
      : `${score.amount} sur ${score.target} ${unit}`;
  }

  return score.total === undefined
    ? `${direction === 'less' ? '' : '+'}${score.added} ${unit} ce mois-ci`
    : scoreLabel(rhythm, score);
};

/** What marks the complete image, which counts the private goals. */
export const PRIVATE_MARK = 'Rien que pour toi';

/** Every text of the image, and its text alternative. */
export const wrappedTexts = (
  { name, month, days, streak, goals }: Summary & { name: string; month: string },
  isComplete: boolean,
) => {
  const texts = {
    name,
    month: `${monthName(month)} ${month.slice(0, 4)}`,
    line: lineForMonth(days),
    count: String(days.done),
    days: daysLabel(days),
    streak: streak && `Meilleure série : ${streakLabel(streak.rhythm, streak.length)}`,
    goals: goals.map(goal => ({ title: goal.title, score: goalScore(goal) })),
    mark: isComplete ? PRIVATE_MARK : null,
  };

  const alt = [
    `${name}, ${wrappedName(month)} ${month.slice(0, 4)}.`,
    ...(texts.mark ? [`${texts.mark}.`] : []),
    daysText(days),
    ...(texts.streak ? [`${texts.streak}.`] : []),
    ...texts.goals.map(({ title, score }) => `${title} : ${score}.`),
  ].join(' ');

  return { ...texts, alt };
};
