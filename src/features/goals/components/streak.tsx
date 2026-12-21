import { excessOf, type Direction } from '@/features/goals/lib/limit';
import type { limitStreaks } from '@/features/goals/lib/limit-streaks';
import type { Rhythm } from '@/features/goals/lib/periods';
import type { currentStreak } from '@/features/goals/lib/progress';
import { streakLabel } from '@/features/goals/lib/target-label';

interface StreakProps {
  goal: {
    rhythm: Rhythm;
    direction: Direction;
    amount: number;
    target: number;
    streak: ReturnType<typeof currentStreak>;
    limitStreaks: ReturnType<typeof limitStreaks>;
  };
  amount: number;
}

/** The streak, record and jokers of a goal whose amount may have changed to `amount`. Nothing for a yearly goal. */
export function Streak({ goal, amount }: StreakProps) {
  const { direction, target, limitStreaks: limit } = goal;
  const isOver = excessOf({ direction, amount, target }) > 0;
  const shown = limit ? limit[isOver ? 'over' : 'held'] : goal.streak;

  if (!shown) {
    return null;
  }

  const { streak, record, jokersLeft } = shown;
  const justReached = !limit && goal.amount < goal.target && amount >= goal.target;
  const current = justReached ? streak + 1 : streak;

  return (
    <>
      <p className="font-semibold">{streakLabel(goal.rhythm, current)}</p>
      <p className="flex flex-wrap gap-x-3 text-sm text-muted-foreground">
        <span>Record : {Math.max(record, current)}</span>
        <span>
          <span aria-hidden>★ </span>Jokers restants : {jokersLeft}
        </span>
      </p>
    </>
  );
}
