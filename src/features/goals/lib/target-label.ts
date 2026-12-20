interface Goal {
  target: number;
  unit: string;
  rhythm: 'daily' | 'weekly' | 'yearly';
  season: number;
}

/** What a goal promises, such as « 3 séances par semaine ». */
export const targetLabel = ({ target, unit, rhythm, season }: Goal) =>
  `${target} ${unit} ${{ daily: 'par jour', weekly: 'par semaine', yearly: `en ${season}` }[rhythm]}`;

/** Where the current period stands, such as « 2 sur 3 séances cette semaine », or « Repos » on a rest day. */
export const progressLabel = ({ target, unit, rhythm, season }: Goal, amount: number) =>
  target === 0
    ? 'Repos'
    : `${amount} sur ${target} ${unit} ${{ daily: 'aujourd’hui', weekly: 'cette semaine', yearly: `en ${season}` }[rhythm]}`;

/** A score, such as « 27 jours sur 30 ». */
export const scoreLabel = (
  rhythm: Goal['rhythm'],
  { done, total }: { done: number; total: number },
) => `${done} ${rhythm === 'weekly' ? 'semaine' : 'jour'}${done > 1 ? 's' : ''} sur ${total}`;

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
