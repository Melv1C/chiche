interface Goal {
  target: number;
  unit: string;
  rhythm: 'daily' | 'weekly' | 'yearly';
  season: number;
}

/** What a goal promises, such as « 3 séances par semaine ». */
export const targetLabel = ({ target, unit, rhythm, season }: Goal) =>
  `${target} ${unit} ${{ daily: 'par jour', weekly: 'par semaine', yearly: `en ${season}` }[rhythm]}`;

/** Where the current period stands, such as « 2 sur 3 séances cette semaine ». */
export const progressLabel = ({ target, unit, rhythm, season }: Goal, amount: number) =>
  `${amount} sur ${target} ${unit} ${{ daily: 'aujourd’hui', weekly: 'cette semaine', yearly: `en ${season}` }[rhythm]}`;
