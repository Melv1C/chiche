import { BellRing, X } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { useReminderCard } from '@/features/reminders/lib/use-reminder-card';

/** Offers to turn on the evening reminder on this device, until the user answers or closes it. */
export function ReminderCard({ serverKey }: { serverKey: string | null }) {
  const { shown, close, activate } = useReminderCard(serverKey);

  if (!shown) {
    return null;
  }

  return (
    <section
      aria-labelledby="reminder-card"
      className="grid gap-4 rounded-xl border bg-card p-4 text-left"
    >
      <div className="flex items-start gap-3">
        <BellRing aria-hidden className="mt-1 size-6 shrink-0" />
        <div className="min-w-0 flex-1">
          <h2 id="reminder-card" className="font-bold">
            Je te relance le soir ?
          </h2>
          <p className="text-muted-foreground">
            S’il te reste des objectifs, je te le rappelle. Une fois par jour, pas plus. Promis.
          </p>
        </div>
        <Button variant="ghost" size="icon" aria-label="Fermer" onClick={close}>
          <X />
        </Button>
      </div>
      <Button
        size="lg"
        onClick={() => {
          void activate();
        }}
      >
        Activer
      </Button>
    </section>
  );
}
