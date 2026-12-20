import { challengeScore, withAmount, type currentChallenge } from '@/features/goals/lib/challenge';
import type { Rhythm } from '@/features/goals/lib/periods';
import { scoreLabel } from '@/features/goals/lib/target-label';

interface ScoreProps {
  goal: { rhythm: Rhythm; challenge: ReturnType<typeof currentChallenge> };
  amount: number;
}

/** The score of a challenge whose current amount may have changed to `amount`. Nothing for another goal, or before a first day or week counts. */
export function Score({ goal, amount }: ScoreProps) {
  if (!goal.challenge) {
    return null;
  }

  const { current, periods } = goal.challenge;

  const score = challengeScore({
    current,
    periods: withAmount(periods, current, amount),
  });

  return score.total > 0 ? <p className="font-semibold">{scoreLabel(goal.rhythm, score)}</p> : null;
}
