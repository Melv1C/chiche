import type { currentStreak } from '@/features/goals/lib/progress';

interface StreakProps {
  goal: {
    rhythm: 'daily' | 'weekly' | 'yearly';
    amount: number;
    target: number;
    streak: ReturnType<typeof currentStreak>;
  };
  amount: number;
}

/** The streak, record and jokers of a goal whose amount may have changed to `amount`. Nothing for a yearly goal. */
export function Streak({ goal, amount }: StreakProps) {
  if (!goal.streak) {
    return null;
  }

  const { streak, record, jokersLeft } = goal.streak;
  const justReached = goal.amount < goal.target && amount >= goal.target;
  const current = justReached ? streak + 1 : streak;

  return (
    <>
      <p className="font-semibold">
        {current} {goal.rhythm === 'daily' ? 'jour' : 'semaine'}
        {current > 1 && 's'} de suite
      </p>
      <p className="flex flex-wrap gap-x-3 text-sm text-muted-foreground">
        <span>Record : {Math.max(record, current)}</span>
        <span>
          <span aria-hidden>★ </span>Jokers restants : {jokersLeft}
        </span>
      </p>
    </>
  );
}
