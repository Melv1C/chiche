/** What a goal promises, such as « 3 séances par semaine ». */
export const targetLabel = ({
  target,
  unit,
  rhythm,
  startDate,
}: {
  target: number;
  unit: string;
  rhythm: 'daily' | 'weekly' | 'yearly';
  startDate: string;
}) =>
  `${target} ${unit} ${{ daily: 'par jour', weekly: 'par semaine', yearly: `en ${startDate.slice(0, 4)}` }[rhythm]}`;
