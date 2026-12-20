import { Link, useRouter } from '@tanstack/react-router';
import { useState, useTransition } from 'react';

import { Failure } from '@/components/failure';
import { Button } from '@/components/ui/button';
import { useAnnounceBadges } from '@/features/badges/lib/use-announce-badges';
import { closeSummary } from '@/features/goals/actions/challenges';
import type { fetchHome } from '@/features/goals/actions/goals';
import { scoreLabel } from '@/features/goals/lib/target-label';
import { lineForScore, lineForTotal } from '@/features/mascot/lib/lines';

type Summary = Awaited<ReturnType<typeof fetchHome>>['summaries'][number];

/** How a finished challenge or shared total went, until the user closes it. */
export function GoalSummary({ summary }: { summary: Summary }) {
  const { id, title, unit, rhythm, score, total, isEditable } = summary;
  const router = useRouter();
  const announceBadges = useAnnounceBadges();
  const [isPending, startTransition] = useTransition();
  const [hasFailed, setHasFailed] = useState(false);

  const close = () => {
    setHasFailed(false);

    startTransition(async () => {
      try {
        announceBadges(await closeSummary({ data: { goalId: id } }));

        await router.invalidate();
      } catch {
        setHasFailed(true);
      }
    });
  };

  return (
    <section aria-labelledby={`summary-${id}`} className="grid gap-3 rounded-xl border bg-card p-4">
      <h2 id={`summary-${id}`} className="text-xl font-bold wrap-break-word">
        {score ? 'Défi terminé' : 'Objectif terminé'} : {title}
      </h2>
      {score && (
        <>
          <p className="font-display text-3xl first-letter:uppercase">
            {scoreLabel(rhythm, score)}
          </p>
          <p className="text-muted-foreground">{lineForScore(score)}</p>
        </>
      )}
      {total && (
        <>
          <p className="font-display text-3xl wrap-break-word">
            {total.amount} sur {total.target} {unit}
          </p>
          <p className="text-muted-foreground">{lineForTotal(total)}</p>
          <ul>
            {total.shares.map(share => (
              <li key={share.id} className="wrap-break-word">
                <span className="font-semibold">{share.isMe ? 'Toi' : share.name}</span> :{' '}
                {share.amount} {unit}
              </li>
            ))}
            {total.formerShare > 0 && (
              <li className="wrap-break-word">
                <span className="font-semibold">Anciens membres</span> : {total.formerShare} {unit}
              </li>
            )}
          </ul>
        </>
      )}
      {hasFailed && <Failure />}
      <div className="flex flex-wrap items-center gap-2">
        <Button aria-label={`Fermer : ${title}`} disabled={isPending} onClick={close}>
          Fermer
        </Button>
        {isEditable && (
          <Button asChild variant="outline">
            <Link to="/objectifs/$goalId" params={{ goalId: id }}>
              Corriger un oubli
            </Link>
          </Button>
        )}
      </div>
    </section>
  );
}
