import { Link } from '@tanstack/react-router';
import { useState } from 'react';

import { Button } from '@/components/ui/button';
import { UNEXPECTED_ERROR } from '@/features/auth/lib/messages';
import { addOne, undoOne, type fetchHome } from '@/features/goals/actions/goals';

type Goal = Awaited<ReturnType<typeof fetchHome>>['goals'][number];

export function GoalCard({ goal }: { goal: Goal }) {
  const year = goal.startDate.slice(0, 4);

  return (
    <li className="flex items-center gap-4 py-4">
      {goal.hasStarted ? (
        <Progress goal={goal} year={year} />
      ) : (
        <div className="relative min-w-0 flex-1">
          <GoalTitle goal={goal} />
          <p className="text-muted-foreground">
            {goal.target} {goal.unit}{' '}
            {{ daily: 'par jour', weekly: 'par semaine', yearly: `en ${year}` }[goal.rhythm]}
          </p>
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

function Progress({ goal, year }: { goal: Goal; year: string }) {
  const [amount, setAmount] = useState(goal.amount);
  const [undoableDays, setUndoableDays] = useState<string[]>([]);
  const [hasFailed, setHasFailed] = useState(false);

  const add = async () => {
    setHasFailed(false);

    setAmount(current => current + 1);

    try {
      const day = await addOne({ data: { goalId: goal.id } });

      setUndoableDays(days => [...days, day]);
    } catch {
      setAmount(current => current - 1);

      setHasFailed(true);
    }
  };

  const undo = async (day: string) => {
    setHasFailed(false);

    setAmount(current => current - 1);

    setUndoableDays(days => days.slice(0, -1));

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
      <Button
        size="lg"
        aria-label={`+1 : ${goal.title}`}
        onClick={() => {
          void add();
        }}
      >
        +1
      </Button>
    </>
  );
}

const count = (amount: number, noun: string) => `${amount} ${noun}${amount > 1 ? 's' : ''}`;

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
      <p className="font-semibold">{count(current, period)} de suite</p>
      <p className="text-sm text-muted-foreground">
        Record : {Math.max(record, current)} · {count(jokersLeft, 'joker')} ce mois-ci
      </p>
    </>
  );
}
