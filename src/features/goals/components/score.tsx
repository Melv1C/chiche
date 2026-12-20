import { challengeScore, withAmount, type currentChallenge } from '@/features/goals/lib/challenge';

interface ScoreProps {
  goal: { challenge: ReturnType<typeof currentChallenge> };
  amount: number;
  today: string;
}

/** The score of a challenge whose amount today may have changed to `amount`. Nothing for another goal, or before a first day counts. */
export function Score({ goal, amount, today }: ScoreProps) {
  if (!goal.challenge) {
    return null;
  }

  const { done, total } = challengeScore(withAmount(goal.challenge.days, today, amount), today);

  return total > 0 ? (
    <p className="font-semibold">
      {done} jour{done > 1 && 's'} sur {total}
    </p>
  ) : null;
}
