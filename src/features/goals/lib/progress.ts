type Rhythm = 'daily' | 'weekly' | 'yearly';

const mondayOf = (day: string) => {
  const date = new Date(day);

  date.setUTCDate(date.getUTCDate() - ((date.getUTCDay() + 6) % 7));

  return date.toISOString().slice(0, 10);
};

const PERIOD_START: Record<Rhythm, (today: string) => string> = {
  daily: today => today,
  weekly: mondayOf,
  yearly: today => `${today.slice(0, 4)}-01-01`,
};

/** The amount and the target of the current day, week or year. `targets` go from oldest to newest. */
export const currentProgress = (
  goal: {
    rhythm: Rhythm;
    targets: { target: number }[];
    entries: { day: string; amount: number }[];
  },
  today: string,
) => {
  const start = PERIOD_START[goal.rhythm](today);

  return {
    amount: goal.entries
      .filter(entry => entry.day >= start)
      .reduce((total, entry) => total + entry.amount, 0),
    target: goal.targets.at(-1)?.target ?? 0,
  };
};
