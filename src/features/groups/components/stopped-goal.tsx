import { useRouter } from '@tanstack/react-router';
import { useState, useTransition } from 'react';

import { Failure } from '@/components/failure';
import { Button } from '@/components/ui/button';
import type { fetchHome } from '@/features/goals/actions/goals';
import { closeStoppedGoal } from '@/features/groups/actions/manage-group';

type Stopped = Awaited<ReturnType<typeof fetchHome>>['stopped'][number];

/** Who stopped a group goal, until the user closes it. */
export function StoppedGoal({ goal: { id, title, name } }: { goal: Stopped }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [hasFailed, setHasFailed] = useState(false);

  const close = () => {
    setHasFailed(false);

    startTransition(async () => {
      try {
        await closeStoppedGoal({ data: { goalId: id } });

        await router.invalidate();
      } catch {
        setHasFailed(true);
      }
    });
  };

  return (
    <section
      aria-labelledby={`stopped-${id}`}
      className="grid justify-items-start gap-3 rounded-xl border bg-card p-4"
    >
      <h2 id={`stopped-${id}`} className="text-xl font-bold wrap-break-word">
        {name} a arrêté {title}
      </h2>
      <p className="text-muted-foreground">Pour tout le groupe. Ce n’est pas toi qui as craqué.</p>
      {hasFailed && <Failure />}
      <Button aria-label={`Fermer : ${title}`} disabled={isPending} onClick={close}>
        Fermer
      </Button>
    </section>
  );
}
