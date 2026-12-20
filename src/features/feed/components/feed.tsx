import { Link } from '@tanstack/react-router';
import { useState, useTransition } from 'react';

import { Failure } from '@/components/failure';
import { Button } from '@/components/ui/button';
import { fetchFeed } from '@/features/feed/actions/feed';
import { ReactionButton } from '@/features/feed/components/reaction-button';

type FeedPage = Awaited<ReturnType<typeof fetchFeed>>;

/** What friends and members of the user's groups did lately. « Voir plus » adds the older events under `firstPage`. */
export function Feed({ firstPage }: { firstPage: FeedPage }) {
  return (
    <section aria-labelledby="feed" className="grid gap-4 border-t pt-6">
      <h2 id="feed" className="text-xl font-bold">
        Du côté de tes amis
      </h2>
      {firstPage.hasFriends || firstPage.events.length > 0 ? (
        <Events key={firstPage.events.at(-1)?.id} firstPage={firstPage} />
      ) : (
        <>
          <p className="text-muted-foreground">
            Aucun ami, aucun témoin. Envoie ton lien, si tu l’oses.
          </p>
          <Button asChild variant="outline" size="lg">
            <Link to="/amis">Envoyer mon lien</Link>
          </Button>
        </>
      )}
    </section>
  );
}

function Events({ firstPage }: { firstPage: FeedPage }) {
  const [olderPages, setOlderPages] = useState<FeedPage[]>([]);
  const [hasFailed, setHasFailed] = useState(false);
  const [isPending, startTransition] = useTransition();

  const events = [firstPage, ...olderPages].flatMap(page => page.events);

  const loadOlder = () => {
    setHasFailed(false);

    startTransition(async () => {
      try {
        const page = await fetchFeed({ data: { before: events.at(-1)?.id } });

        setOlderPages(pages => [...pages, page]);
      } catch {
        setHasFailed(true);
      }
    });
  };

  if (events.length === 0) {
    return (
      <p className="text-muted-foreground">Rien à signaler. Tes amis promettent en silence.</p>
    );
  }

  return (
    <>
      <ul className="divide-y">
        {events.map(({ id, name, text, createdAt, reactions }) => (
          <li key={id} className="py-3">
            <p className="wrap-break-word">
              <span className="font-bold">{name}</span> {text}
            </p>
            <p className="text-sm text-muted-foreground">
              {createdAt.toLocaleDateString('fr-BE', {
                day: 'numeric',
                month: 'long',
                timeZone: 'Europe/Brussels',
              })}
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              {reactions.map(reaction => (
                <ReactionButton key={reaction.emoji} eventId={id} reaction={reaction} />
              ))}
            </div>
          </li>
        ))}
      </ul>
      {hasFailed && <Failure />}
      {(olderPages.at(-1) ?? firstPage).hasOlder && (
        <Button variant="outline" disabled={isPending} onClick={loadOlder}>
          Voir plus
        </Button>
      )}
    </>
  );
}
