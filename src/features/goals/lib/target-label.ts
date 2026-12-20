interface Goal {
  target: number;
  unit: string;
  rhythm: 'daily' | 'weekly' | 'yearly';
  startDate: string;
}

/** What a goal promises, such as « 3 séances par semaine ». */
export const targetLabel = ({ target, unit, rhythm, startDate }: Goal) =>
  `${target} ${unit} ${{ daily: 'par jour', weekly: 'par semaine', yearly: `en ${startDate.slice(0, 4)}` }[rhythm]}`;

/** Where the current period stands, such as « 2 sur 3 séances cette semaine ». */
export const progressLabel = ({ target, unit, rhythm, startDate }: Goal, amount: number) =>
  `${amount} sur ${target} ${unit} ${{ daily: 'aujourd’hui', weekly: 'cette semaine', yearly: `en ${startDate.slice(0, 4)}` }[rhythm]}`;
