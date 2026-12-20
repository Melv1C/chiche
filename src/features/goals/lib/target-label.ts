interface Goal {
  target: number;
  unit: string;
  rhythm: 'daily' | 'weekly' | 'yearly';
  season: number;
  /** The last day of a challenge or of a total between two dates */
  endDate?: string | null;
  /** Whether a group adds up to the target together */
  isShared?: boolean | null;
}

/** A day in full, such as « 1er janvier 2027 ». */
export const longDate = (day: string) =>
  new Date(day)
    .toLocaleDateString('fr-BE', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      timeZone: 'UTC',
    })
    .replace(/^1 /u, '1er ');

const yearlyPeriod = ({ season, endDate }: Pick<Goal, 'season' | 'endDate'>) =>
  endDate ? `jusqu’au ${longDate(endDate)}` : `en ${season}`;

/** What a goal promises, such as « 3 séances par semaine » or « 1000 km à nous tous en 2027 ». */
export const targetLabel = ({ target, unit, rhythm, season, endDate, isShared }: Goal) =>
  `${target} ${unit} ${isShared === true ? 'à nous tous ' : ''}${{ daily: 'par jour', weekly: 'par semaine', yearly: yearlyPeriod({ season, endDate }) }[rhythm]}`;

/** Where the current period stands, such as « 2 sur 3 séances cette semaine », or « Repos » on a rest day. */
export const progressLabel = ({ target, unit, rhythm, season, endDate }: Goal, amount: number) =>
  target === 0
    ? 'Repos'
    : `${amount} sur ${target} ${unit} ${{ daily: 'aujourd’hui', weekly: 'cette semaine', yearly: yearlyPeriod({ season, endDate }) }[rhythm]}`;

/** A score, such as « 27 jours sur 30 ». A late member may have nothing that counts. */
export const scoreLabel = (
  rhythm: Goal['rhythm'],
  { done, total }: { done: number; total: number },
) =>
  total === 0
    ? 'rien à compter'
    : `${done} ${rhythm === 'weekly' ? 'semaine' : 'jour'}${done > 1 ? 's' : ''} sur ${total}`;

/** A streak, such as « 3 jours de suite ». */
export const streakLabel = (rhythm: Goal['rhythm'], streak: number) =>
  `${streak} ${rhythm === 'weekly' ? 'semaine' : 'jour'}${streak > 1 ? 's' : ''} de suite`;

/** How many members of a group reached their target, such as « 3 sur 4 l’ont fait aujourd’hui ». */
export const groupLabel = (
  { rhythm, season }: Pick<Goal, 'rhythm' | 'season'>,
  { done, total }: { done: number; total: number },
) =>
  `${done} sur ${total} ${done > 1 ? 'l’ont' : 'l’a'} fait ${{ daily: 'aujourd’hui', weekly: 'cette semaine', yearly: `en ${season}` }[rhythm]}`;
