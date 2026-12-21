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

const activeLabel = ({ done, total }: Summary['active']) =>
  `${done > 1 ? 'jours actifs' : 'jour actif'} sur ${total}`;

/** The active days and what the mascot says about them, such as « 0 jour actif sur 30. Au moins, c’est régulier. » */
export const activeText = (active: Summary['active']) =>
  `${active.done} ${activeLabel(active)}. ${lineForMonth(active)}`;

const goalScore = ({ rhythm, unit, score }: Summary['goals'][number]) =>
  score.total === undefined ? `+${score.added} ${unit} ce mois-ci` : scoreLabel(rhythm, score);

/** What marks the complete image, which counts the private goals. */
export const PRIVATE_MARK = 'Rien que pour toi';

/** Every text of the image, and its text alternative. */
export const wrappedTexts = (
  { name, month, active, streak, goals }: Summary & { name: string; month: string },
  isComplete: boolean,
) => {
  const texts = {
    name,
    month: `${monthName(month)} ${month.slice(0, 4)}`,
    line: lineForMonth(active),
    count: String(active.done),
    active: activeLabel(active),
    streak: streak && `Meilleure série : ${streakLabel(streak.rhythm, streak.length)}`,
    goals: goals.map(goal => ({ title: goal.title, score: goalScore(goal) })),
    mark: isComplete ? PRIVATE_MARK : null,
  };

  const alt = [
    `${name}, ${wrappedName(month)} ${month.slice(0, 4)}.`,
    ...(texts.mark ? [`${texts.mark}.`] : []),
    activeText(active),
    ...(texts.streak ? [`${texts.streak}.`] : []),
    ...texts.goals.map(({ title, score }) => `${title} : ${score}.`),
  ].join(' ');

  return { ...texts, alt };
};
