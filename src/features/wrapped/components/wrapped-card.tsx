import { Link, useRouter } from '@tanstack/react-router';
import { X } from 'lucide-react';
import { useState, useTransition } from 'react';

import { Failure } from '@/components/failure';
import { Button } from '@/components/ui/button';
import { closeWrappedCard, type fetchWrappedCard } from '@/features/wrapped/actions/wrapped';
import { activeText, wrappedName } from '@/features/wrapped/lib/labels';

type Wrapped = NonNullable<Awaited<ReturnType<typeof fetchWrappedCard>>>;

/** Leads to the wrapped of the past month, until the user closes it. */
export function WrappedCard({ wrapped: { month, active } }: { wrapped: Wrapped }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [hasFailed, setHasFailed] = useState(false);

  const close = () => {
    setHasFailed(false);

    startTransition(async () => {
      try {
        await closeWrappedCard({ data: { month } });

        await router.invalidate();
      } catch {
        setHasFailed(true);
      }
    });
  };

  return (
    <section
      aria-labelledby="wrapped-card"
      className="grid gap-4 rounded-xl border bg-card p-4 text-left"
    >
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <h2 id="wrapped-card" className="text-xl font-bold">
            Ton {wrappedName(month)} est prêt
          </h2>
          <p className="text-muted-foreground">{activeText(active)}</p>
        </div>
        <Button
          variant="ghost"
          size="icon"
          aria-label="Fermer"
          disabled={isPending}
          onClick={close}
        >
          <X />
        </Button>
      </div>
      {hasFailed && <Failure />}
      <Button asChild size="lg">
        <Link to="/bilan">Voir mon bilan</Link>
      </Button>
    </section>
  );
}
