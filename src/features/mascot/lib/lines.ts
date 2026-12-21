import type { Direction } from '@/features/goals/lib/limit';

import type { Mood } from './mood';

const LINES: Record<Mood, string[]> = {
  mocking: [
    'Je ne dis rien. Mais je regarde.',
    'Tu as dit « chiche ». J’ai des témoins.',
    'Prends ton temps. Enfin, pas trop.',
    'Tes excuses sont prêtes, au moins ?',
    'J’y crois. Non, je plaisante.',
  ],
  surprised: [
    'Attends. Tu l’as vraiment fait ?',
    'Encore ? Mais qui es-tu ?',
    'Quelqu’un t’a pris ton téléphone ?',
    'Ça alors. Je n’avais rien préparé.',
    'Tu avances. C’est louche.',
  ],
  proud: [
    'Objectif atteint. J’avais parié contre toi.',
    'Promesse tenue. C’est presque vexant.',
    'Bravo. Voilà, je l’ai dit.',
    'C’est fait. Tu peux frimer. Doucement.',
    'Rien à redire. J’ai horreur de ça.',
  ],
  warning: [
    'C’était le dernier. Je compte, moi.',
    'Stop. Pose ça.',
    'Tu es pile à la limite. Ne bouge plus.',
    'Encore un et je boude.',
    'La suite, c’est non.',
  ],
  sulking: [
    'Je ne boude pas. Je germe.',
    'J’attendais mieux. Enfin, j’attendais.',
    'Même le houmous a plus d’ambition.',
    'Ne me regarde pas. Regarde ta promesse.',
    'Et dire que je croyais en toi.',
  ],
};

/** What the mascot says in this mood. Each `turn` gives the next line. */
export const lineFor = (mood: Mood, turn: number) => LINES[mood][turn % LINES[mood].length];

/** What the mascot says about the score of a finished challenge. */
export const lineForScore = ({ done, total }: { done: number; total: number }) => {
  if (total === 0) {
    return 'Arriver trop tard pour rater quoi que ce soit. Malin.';
  }

  if (done === total) {
    return 'Tout. Tu as tout fait. Je vérifie encore.';
  }

  if (done === 0) {
    return 'Zéro. Au moins, c’est régulier.';
  }

  return done * 2 >= total
    ? 'Presque. Le mot préféré de ceux qui ratent.'
    : 'Tu as surtout relevé le défi de ne pas le faire.';
};

/** What the mascot says about a finished total of a group. */
export const lineForTotal = ({ amount, target }: { amount: number; target: number }) => {
  if (amount >= target) {
    return 'Vous l’avez fait. À plusieurs, d’accord, mais quand même.';
  }

  if (amount === 0) {
    return 'Zéro, et à plusieurs. Ça, c’est du travail d’équipe.';
  }

  return amount * 2 >= target
    ? 'Presque. Chacun comptait sur les autres, j’imagine.'
    : 'Tout un groupe, et si peu d’élan.';
};

/** What the mascot says about the active days of a month, or with « less », the held ones. */
export const lineForMonth = ({
  direction,
  done,
  total,
}: {
  direction: Direction;
  done: number;
  total: number;
}) => {
  if (done === 0) {
    return 'Au moins, c’est régulier.';
  }

  if (done === total) {
    return direction === 'less'
      ? 'Pas un écart. Je cherche encore la faille.'
      : 'Pas un jour de repos. Tu me fais presque peur.';
  }

  return done * 2 >= total
    ? 'Pas mal. Ne le répète à personne.'
    : 'Tes excuses ont mieux tenu que toi.';
};
