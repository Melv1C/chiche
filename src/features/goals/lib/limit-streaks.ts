import { PERIOD_START } from './periods';
import { currentStreak } from './progress';

/** The streak of a limit while its current day, week or month is held, and once it is over the limit: a tap goes from one to the other. Null for another goal. */
export const limitStreaks = (goal: Parameters<typeof currentStreak>[0], today: string) => {
  if (goal.direction !== 'less') {
    return null;
  }

  const start = PERIOD_START[goal.rhythm](today);
  const past = goal.entries.filter(({ day }) => day < start);

  return {
    held: currentStreak({ ...goal, entries: past }, today),
    over: currentStreak({ ...goal, entries: [...past, { day: today, amount: Infinity }] }, today),
  };
};
