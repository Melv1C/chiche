import { challengeScore, currentChallenge } from './challenge';
import { addDays } from './season';
import { isReached } from './target';

type Goal = Parameters<typeof currentChallenge>[0];

/** The score of a whole challenge, once it is over. Null for another goal. `targets` go from oldest to newest. */
export const finalScore = (goal: Goal) => {
  const challenge = goal.endDate === null ? null : currentChallenge(goal, addDays(goal.endDate, 1));

  return challenge && challengeScore(challenge);
};

/** Whether a challenge has reached its last day or week, at least one reached and none missed. `targets` go from oldest to newest. */
export const isPerfect = (goal: Goal, today: string) => {
  const challenge = currentChallenge(goal, today);

  return (
    challenge !== null &&
    challenge.periods.length === challenge.length &&
    challenge.periods.some(isReached) &&
    challenge.periods.every(period => period.target === 0 || isReached(period))
  );
};
