import { Link } from '@tanstack/react-router';
import { useState, type PropsWithChildren } from 'react';

import { Button } from '@/components/ui/button';
import { AnnounceContext, type UnlockedBadges } from '@/features/badges/lib/use-announce-badges';

import { Medal } from './medal';

/** Shows the badges that an action has just unlocked, until the user closes them. */
export function BadgeAnnouncer({ children }: PropsWithChildren) {
  const [badges, setBadges] = useState<UnlockedBadges>([]);

  const close = () => {
    setBadges([]);
  };

  return (
    <AnnounceContext value={setBadges}>
      {children}
      <section
        aria-live="polite"
        aria-label="Nouveaux badges"
        className="fixed inset-x-0 top-0 z-10 mx-auto max-w-md"
      >
        {badges.length > 0 && (
          <div className="m-3 grid gap-3 rounded-3xl border bg-card p-4 shadow-lg">
            <p className="font-semibold">
              {badges.length > 1 ? 'Badges débloqués' : 'Badge débloqué'}
            </p>
            {badges.map(({ id, name, mark }) => (
              <div key={id} className="flex items-center gap-3">
                <Medal mark={mark} look="unlocked" />
                <p className="font-display text-xl">{name}</p>
              </div>
            ))}
            <div className="flex justify-end gap-2">
              <Button variant="ghost" onClick={close}>
                Continuer
              </Button>
              <Button asChild>
                <Link to="/badges" onClick={close}>
                  Voir mes badges
                </Link>
              </Button>
            </div>
          </div>
        )}
      </section>
    </AnnounceContext>
  );
}
