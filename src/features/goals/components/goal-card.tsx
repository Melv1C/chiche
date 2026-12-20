import { Link } from '@tanstack/react-router';
import { useState } from 'react';

import { Button } from '@/components/ui/button';
import { UNEXPECTED_ERROR } from '@/features/auth/lib/messages';
import { useAnnounceBadges } from '@/features/badges/lib/use-announce-badges';
import { addOne, undoOne, type fetchHome } from '@/features/goals/actions/goals';
import { Pod } from '@/features/goals/components/pod';
import { targetLabel } from '@/features/goals/lib/target-label';

type Goal = Awaited<ReturnType<typeof fetchHome>>['goals'][number];

interface GoalCardProps {
  goal: Goal;
  today: string;
  onAdd: (hasReachedTarget: boolean) => void;
  onTakeBack: () => void;
}

export function GoalCard(props: GoalCardProps) {
  const { goal } = props;
  const year = goal.startDate.slice(0, 4);

  return (
    <li className="py-4">
      {goal.hasStarted ? (
        <Progress {...props} year={year} />
      ) : (
        <div className="relative">
          <GoalTitle goal={goal} />
          <p className="text-muted-foreground">{targetLabel(goal)}</p>
          <p className="text-muted-foreground">Commence le 1er janvier {year}</p>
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

function Progress({ goal, today, year, onAdd, onTakeBack }: GoalCardProps & { year: string }) {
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
    <>
      <div className="flex items-start gap-2">
        <div className="relative min-w-0 flex-1">
          <GoalTitle goal={goal} />
          <p aria-live="polite" className="text-muted-foreground">
            {amount} sur {goal.target} {goal.unit}{' '}
            {{ daily: 'aujourd’hui', weekly: 'cette semaine', yearly: `en ${year}` }[goal.rhythm]}
          </p>
          {goal.streak && (
            <Streak
              {...goal.streak}
              justReached={goal.amount < goal.target && amount >= goal.target}
              period={goal.rhythm === 'daily' ? 'jour' : 'semaine'}
            />
          )}
          {hasFailed && (
            <p role="alert" className="text-sm text-destructive">
              {UNEXPECTED_ERROR}
            </p>
          )}
        </div>
        {lastDay !== undefined && (
          <Button
            variant="ghost"
            aria-label={`Annuler : ${goal.title}`}
            onClick={() => {
              void undo(lastDay);
            }}
          >
            Annuler
          </Button>
        )}
      </div>
      <div className="mt-3 flex items-center gap-3">
        <Pod goal={goal} amount={amount} today={today} />
        <Button
          size="round"
          aria-label={`+1 : ${goal.title}`}
          onClick={() => {
            void add();
          }}
        >
          +1
        </Button>
      </div>
    </>
  );
}

function Streak({
  streak,
  record,
  jokersLeft,
  justReached,
  period,
}: NonNullable<Goal['streak']> & { justReached: boolean; period: string }) {
  const current = justReached ? streak + 1 : streak;

  return (
    <>
      <p className="font-semibold">
        {current} {period}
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
