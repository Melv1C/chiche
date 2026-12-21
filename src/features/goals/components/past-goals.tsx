import { useRouter } from '@tanstack/react-router';
import { useState, useTransition } from 'react';

import { Failure } from '@/components/failure';
import { Button } from '@/components/ui/button';
import { useAnnounceBadges } from '@/features/badges/lib/use-announce-badges';
import { keepGoal } from '@/features/goals/actions/edit-goal';
import type { fetchHome } from '@/features/goals/actions/goals';
import { targetLabel } from '@/features/goals/lib/target-label';

import { DropGoal, EditForm } from './goal-settings';

type Goal = Awaited<ReturnType<typeof fetchHome>>['toChoose'][number];

/** Last year's goals, each to keep, adjust or drop. Nothing once the user has chosen for all of them. */
export function PastGoals({ goals }: { goals: Goal[] }) {
  const [adjustedId, setAdjustedId] = useState<string>();

  if (goals.length === 0) {
    return null;
  }

  return (
    <section aria-labelledby="past-goals" className="rounded-xl border bg-card px-4 pt-4">
      <h2 id="past-goals" className="text-xl font-bold">
        Ton année {goals[0].season} est finie
      </h2>
      <p className="text-muted-foreground">On remet ça, ou tu te défiles ?</p>
      <ul className="divide-y">
        {goals.map(goal => (
          <li key={goal.id} className="grid gap-3 py-4">
            <div>
              <h3 className="font-bold wrap-break-word">{goal.title}</h3>
              <p className="wrap-break-word text-muted-foreground first-letter:uppercase">
                {targetLabel(goal)}
              </p>
            </div>
            {goal.id === adjustedId ? (
              <EditForm
                goalId={goal.id}
                goal={goal}
                onClose={() => {
                  setAdjustedId(undefined);
                }}
              />
            ) : (
              <Choices
                goal={goal}
                onAdjust={() => {
                  setAdjustedId(goal.id);
                }}
              />
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

function Choices({ goal, onAdjust }: { goal: Goal; onAdjust: () => void }) {
  const router = useRouter();
  const announceBadges = useAnnounceBadges();
  const [isPending, startTransition] = useTransition();
  const [hasFailed, setHasFailed] = useState(false);

  const keep = () => {
    setHasFailed(false);

    startTransition(async () => {
      try {
        announceBadges(await keepGoal({ data: { goalId: goal.id } }));

        await router.invalidate();
      } catch {
        setHasFailed(true);
      }
    });
  };

  return (
    <>
      {hasFailed && <Failure />}
      <div className="flex flex-wrap items-center gap-2">
        <Button aria-label={`Garder : ${goal.title}`} disabled={isPending} onClick={keep}>
          Garder
        </Button>
        {goal.group?.isCreator !== false && (
          <Button variant="outline" aria-label={`Adapter : ${goal.title}`} onClick={onAdjust}>
            Adapter
          </Button>
        )}
        <DropGoal
          goalId={goal.id}
          isGroup={goal.group !== null}
          trigger={
            <>
              Abandonner<span className="sr-only"> : {goal.title}</span>
            </>
          }
        />
      </div>
    </>
  );
}
