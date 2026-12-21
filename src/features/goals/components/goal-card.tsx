import { Link } from '@tanstack/react-router';
import { useState, useTransition, type ReactNode } from 'react';

import { Button } from '@/components/ui/button';
import { UNEXPECTED_ERROR } from '@/features/auth/lib/messages';
import { useAnnounceBadges } from '@/features/badges/lib/use-announce-badges';
import { setDay } from '@/features/goals/actions/days';
import { addToday, undoAdd, type fetchHome } from '@/features/goals/actions/goals';
import { Pod } from '@/features/goals/components/pod';
import { Score } from '@/features/goals/components/score';
import { Streak } from '@/features/goals/components/streak';
import { isOnTrack, isRest } from '@/features/goals/lib/target';
import {
  groupLabel,
  longDate,
  progressLabel,
  targetLabel,
} from '@/features/goals/lib/target-label';
import { limitMood, type Mood } from '@/features/mascot/lib/mood';

type Goal = Awaited<ReturnType<typeof fetchHome>>['goals'][number];

interface GoalCardProps {
  goal: Goal;
  today: string;
  onReact: (mood: Mood) => void;
}

export function GoalCard(props: GoalCardProps) {
  const { goal } = props;

  const ProgressOfKind =
    goal.challenge && goal.rhythm === 'daily' ? DailyChallengeProgress : Progress;

  return (
    <li className="py-4">
      {goal.hasStarted ? (
        <ProgressOfKind {...props} />
      ) : (
        <div className="relative">
          <GoalTitle goal={goal} />
          {!goal.challenge && (
            <p className="text-muted-foreground first-letter:uppercase">{targetLabel(goal)}</p>
          )}
          <p className="text-muted-foreground">Commence le {longDate(goal.startDate)}</p>
        </div>
      )}
    </li>
  );
}

function GoalTitle({ goal }: { goal: Goal }) {
  return (
    <h2 className="text-xl font-bold wrap-break-word">
      <Link
        to="/objectifs/$goalId"
        params={{ goalId: goal.id }}
        className="after:absolute after:inset-0"
      >
        {goal.title}
      </Link>
    </h2>
  );
}

function Progress({ goal, today, onReact }: GoalCardProps) {
  const [progress, setProgress] = useState({ amount: goal.amount, share: goal.share });
  const { amount, share } = progress;
  const announceBadges = useAnnounceBadges();
  const [undoableAdds, setUndoableAdds] = useState<{ day: string; amount: number }[]>([]);
  const [isPending, startTransition] = useTransition();
  const [hasFailed, setHasFailed] = useState(false);

  const change = (count: number) => {
    setProgress(current => ({
      amount: current.amount + count,
      share: current.share === null ? null : current.share + count,
    }));
  };

  const add = (added: 'one' | 'missing') => {
    const count = added === 'one' ? 1 : goal.target - amount;

    setHasFailed(false);

    change(count);

    onReact(
      limitMood(goal, amount + count) ?? (amount + count >= goal.target ? 'proud' : 'surprised'),
    );

    startTransition(async () => {
      try {
        const { badges, ...undoable } = await addToday({ data: { goalId: goal.id, added } });

        setUndoableAdds(adds => [...adds, undoable]);

        announceBadges(badges);
      } catch {
        change(-count);

        onReact(limitMood(goal, amount) ?? 'sulking');

        setHasFailed(true);
      }
    });
  };

  const undo = (undoable: { day: string; amount: number }) => {
    setHasFailed(false);

    change(-undoable.amount);

    setUndoableAdds(adds => adds.slice(0, -1));

    onReact(limitMood(goal, amount - undoable.amount) ?? 'sulking');

    startTransition(async () => {
      try {
        await undoAdd({ data: { goalId: goal.id, ...undoable } });
      } catch {
        change(undoable.amount);

        setUndoableAdds(adds => [...adds, undoable]);

        setHasFailed(true);
      }
    });
  };

  const lastAdd = undoableAdds.at(-1);

  return (
    <ProgressLayout
      goal={goal}
      amount={amount}
      share={share}
      today={today}
      hasFailed={hasFailed}
      undo={
        lastAdd !== undefined && (
          <Button
            variant="ghost"
            disabled={isPending}
            aria-label={`Annuler : ${goal.title}`}
            onClick={() => {
              undo(lastAdd);
            }}
          >
            Annuler
          </Button>
        )
      }
    >
      <Button
        size="round"
        aria-label={`+1 : ${goal.title}`}
        onClick={() => {
          add('one');
        }}
      >
        +1
      </Button>
      {goal.challenge && amount < goal.target && (
        <Button
          size="lg"
          aria-label={`Fait : ${goal.title}`}
          onClick={() => {
            add('missing');
          }}
        >
          Fait
        </Button>
      )}
    </ProgressLayout>
  );
}

function DailyChallengeProgress({ goal, today, onReact }: GoalCardProps) {
  const [amount, setAmount] = useState(goal.amount);
  const announceBadges = useAnnounceBadges();
  const [isPending, startTransition] = useTransition();
  const [hasFailed, setHasFailed] = useState(false);

  const isDone = amount >= goal.target;

  const save = (next: number) => {
    setHasFailed(false);

    setAmount(next);

    if (isDone) {
      onReact('sulking');
    } else {
      onReact('proud');
    }

    startTransition(async () => {
      try {
        announceBadges(await setDay({ data: { goalId: goal.id, day: today, amount: next } }));
      } catch {
        setAmount(amount);

        setHasFailed(true);

        if (!isDone) {
          onReact('sulking');
        }
      }
    });
  };

  return (
    <ProgressLayout goal={goal} amount={amount} today={today} hasFailed={hasFailed}>
      {goal.amount < goal.target && (
        <Button
          variant={isDone ? 'ghost' : 'default'}
          size="lg"
          aria-label={`${isDone ? 'Annuler' : 'Fait'} : ${goal.title}`}
          disabled={isPending}
          onClick={() => {
            save(isDone ? goal.amount : goal.target);
          }}
        >
          {isDone ? 'Annuler' : 'Fait'}
        </Button>
      )}
    </ProgressLayout>
  );
}

function ProgressLayout({
  goal,
  amount,
  share = null,
  today,
  hasFailed,
  undo,
  children,
}: Pick<GoalCardProps, 'goal' | 'today'> & {
  amount: number;
  share?: number | null;
  hasFailed: boolean;
  undo?: ReactNode;
  children: ReactNode;
}) {
  return (
    <>
      <div className="flex items-start gap-2">
        <div className="relative min-w-0 flex-1">
          <GoalTitle goal={goal} />
          <p aria-live="polite" className="text-muted-foreground first-letter:uppercase">
            {progressLabel(goal, amount)}
            {share !== null && `, dont ${share} de toi`}
          </p>
          <Streak goal={goal} amount={amount} />
          <Score goal={goal} amount={amount} />
          {goal.others && !isRest(goal) && (
            <p className="text-sm text-muted-foreground">
              {groupLabel(goal, {
                done: goal.others.done + (isOnTrack({ ...goal, amount }) ? 1 : 0),
                total: goal.others.count + 1,
              })}
            </p>
          )}
          {hasFailed && (
            <p role="alert" className="text-sm text-destructive">
              {UNEXPECTED_ERROR}
            </p>
          )}
        </div>
        {undo}
      </div>
      <div className="mt-3 flex items-center gap-3">
        <Pod goal={goal} amount={amount} today={today} />
        {children}
      </div>
    </>
  );
}
