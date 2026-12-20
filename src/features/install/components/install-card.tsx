import { Share, SquarePlus, X } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { useInstallPrompt } from '@/features/install/lib/use-install-prompt';

/** Shows how to put Chiche on the home screen of a phone or a tablet, until the user closes it. */
export function InstallCard() {
  const { prompt, close, openDialog } = useInstallPrompt();

  if (!prompt) {
    return null;
  }

  return (
    <section
      aria-labelledby="install-card"
      className="grid gap-4 rounded-xl border bg-card p-4 text-left"
    >
      <div className="flex items-start gap-3">
        <img src="/icon-192.png" alt="" width={48} height={48} className="rounded-xl border" />
        <div className="min-w-0 flex-1">
          <h2 id="install-card" className="font-bold">
            Mets-moi sur ton écran d’accueil.
          </h2>
          <p className="text-muted-foreground">Tu auras plus de mal à m’éviter.</p>
        </div>
        <Button variant="ghost" size="icon" aria-label="Fermer" onClick={close}>
          <X />
        </Button>
      </div>
      {prompt === 'steps' ? (
        <ol className="grid gap-2">
          <li className="flex items-center gap-3">
            <Share aria-hidden className="size-5 shrink-0" />
            <span>
              Touche <strong>Partager</strong> (parfois sous ⋯).
            </span>
          </li>
          <li className="flex items-center gap-3">
            <SquarePlus aria-hidden className="size-5 shrink-0" />
            <span>
              Choisis <strong>Sur l’écran d’accueil</strong>.
            </span>
          </li>
        </ol>
      ) : (
        <Button size="lg" onClick={openDialog}>
          Installer l’application
        </Button>
      )}
    </section>
  );
}
