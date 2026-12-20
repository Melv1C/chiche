import { currentProgress } from './progress';

/** What the goal's owner added to the shared total of the current period. Null for another goal. */
export const currentShare = (goal: Parameters<typeof currentProgress>[0], today: string) =>
  goal.groupEntries ? currentProgress({ ...goal, groupEntries: undefined }, today).amount : null;
