import { Failure } from '@/components/failure';
import { Button } from '@/components/ui/button';
import type { fetchGoal } from '@/features/goals/actions/days';
import { isReached, isRest } from '@/features/goals/lib/target';
import { progressLabel } from '@/features/goals/lib/target-label';
import type { GoalLog } from '@/features/goals/lib/use-goal-log';

import { LogButton } from './disc';
import { Periods } from './periods';
import { Score } from './score';
import { Streak } from './streak';

type Goal = NonNullable<Awaited<ReturnType<typeof fetchGoal>>['progress']>;

/** Where the current period of a goal stands, in full: its disc to log more, its streak or its score, and its days or weeks. */
export function GoalProgress({ goal, log, today }: { goal: Goal; log: GoalLog; today: string }) {
  const { amount, share } = log.progressOf(goal);

  const canFinishWeek =
    goal.challenge !== null &&
    goal.rhythm === 'weekly' &&
    !isReached({ amount, target: goal.target });

  return (
    <section aria-label="Progression" className="grid gap-5">
      <div className="flex items-center gap-4">
        <div className="min-w-0 flex-1">
          <p aria-live="polite" className="text-lg wrap-break-word first-letter:uppercase">
            {progressLabel(goal, amount)}
            {share !== null && `, dont ${share} de toi`}
          </p>
          <Streak goal={goal} amount={amount} />
          <Score goal={goal} amount={amount} />
          {log.failedId === goal.id && <Failure />}
        </div>
        {!isRest(goal) && <LogButton goal={goal} log={log} size="big" />}
      </div>
      {canFinishWeek && (
        <Button
          size="lg"
          variant="outline"
          aria-label={`Fait : ${goal.title}`}
          onClick={() => {
            log.add(goal, 'missing');
          }}
        >
          Fait : toute la semaine
        </Button>
      )}
      <Periods goal={goal} amount={amount} today={today} />
    </section>
  );
}
