import { Link } from '@tanstack/react-router';
import { useState, useTransition, type ReactNode } from 'react';

import { Button } from '@/components/ui/button';
import { UNEXPECTED_ERROR } from '@/features/auth/lib/messages';
import { useAnnounceBadges } from '@/features/badges/lib/use-announce-badges';
import { setDay } from '@/features/goals/actions/days';
import { addOne, undoOne, type fetchHome } from '@/features/goals/actions/goals';
import { Pod } from '@/features/goals/components/pod';
import { Score } from '@/features/goals/components/score';
import { Streak } from '@/features/goals/components/streak';
import { longDate, progressLabel, targetLabel } from '@/features/goals/lib/target-label';

type Goal = Awaited<ReturnType<typeof fetchHome>>['goals'][number];

interface GoalCardProps {
  goal: Goal;
  today: string;
  onAdd: (hasReachedTarget: boolean) => void;
  onTakeBack: () => void;
}

export function GoalCard(props: GoalCardProps) {
  const { goal } = props;
  const ProgressOfKind = goal.challenge ? ChallengeProgress : Progress;

  return (
    <li className="py-4">
      {goal.hasStarted ? (
        <ProgressOfKind {...props} />
      ) : (
        <div className="relative">
          <GoalTitle goal={goal} />
          {!goal.challenge && <p className="text-muted-foreground">{targetLabel(goal)}</p>}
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

function Progress({ goal, today, onAdd, onTakeBack }: GoalCardProps) {
  const [amount, setAmount] = useState(goal.amount);
  const announceBadges = useAnnounceBadges();
  const [undoableDays, setUndoableDays] = useState<string[]>([]);
  const [hasFailed, setHasFailed] = useState(false);

  const add = async () => {
    setHasFailed(false);

    setAmount(current => current + 1);

    onAdd(amount + 1 >= goal.target);

    try {
      const { day, badges } = await addOne({ data: { goalId: goal.id } });

      setUndoableDays(days => [...days, day]);

      announceBadges(badges);
    } catch {
      setAmount(current => current - 1);

      onTakeBack();

      setHasFailed(true);
    }
  };

  const undo = async (day: string) => {
    setHasFailed(false);

    setAmount(current => current - 1);

    setUndoableDays(days => days.slice(0, -1));

    onTakeBack();

    try {
      await undoOne({ data: { goalId: goal.id, day } });
    } catch {
      setAmount(current => current + 1);

      setUndoableDays(days => [...days, day]);

      setHasFailed(true);
    }
  };

  const lastDay = undoableDays.at(-1);

  return (
    <ProgressLayout
      goal={goal}
      amount={amount}
      today={today}
      hasFailed={hasFailed}
      undo={
        lastDay !== undefined && (
          <Button
            variant="ghost"
            aria-label={`Annuler : ${goal.title}`}
            onClick={() => {
              void undo(lastDay);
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
          void add();
        }}
      >
        +1
      </Button>
    </ProgressLayout>
  );
}

function ChallengeProgress({ goal, today, onAdd, onTakeBack }: GoalCardProps) {
  const [amount, setAmount] = useState(goal.amount);
  const announceBadges = useAnnounceBadges();
  const [isPending, startTransition] = useTransition();
  const [hasFailed, setHasFailed] = useState(false);

  const isDone = amount >= goal.target;

  const save = (next: number) => {
    setHasFailed(false);

    setAmount(next);

    if (isDone) {
      onTakeBack();
    } else {
      onAdd(true);
    }

    startTransition(async () => {
      try {
        announceBadges(await setDay({ data: { goalId: goal.id, day: today, amount: next } }));
      } catch {
        setAmount(amount);

        setHasFailed(true);

        if (!isDone) {
          onTakeBack();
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
  today,
  hasFailed,
  undo,
  children,
}: Pick<GoalCardProps, 'goal' | 'today'> & {
  amount: number;
  hasFailed: boolean;
  undo?: ReactNode;
  children: ReactNode;
}) {
  return (
    <>
      <div className="flex items-start gap-2">
        <div className="relative min-w-0 flex-1">
          <GoalTitle goal={goal} />
          <p aria-live="polite" className="text-muted-foreground">
            {progressLabel(goal, amount)}
          </p>
          <Streak goal={goal} amount={amount} />
          <Score goal={goal} amount={amount} today={today} />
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
