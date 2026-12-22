import { Link, createFileRoute, useRouter } from '@tanstack/react-router';

import { ConfirmAction } from '@/components/confirm-action';
import { AppPage } from '@/components/layout/app-page';
import { ShareLink } from '@/components/share-link';
import { fetchFeed, fetchReceivedReactions } from '@/features/feed/actions/feed';
import { Feed } from '@/features/feed/components/feed';
import { ReceivedReactions } from '@/features/feed/components/received-reactions';
import { fetchFriends, removeFriend, replaceLink } from '@/features/friends/actions/friends';
import { pageTitle } from '@/lib/site';

export const Route = createFileRoute('/amis/')({
  loader: async () => {
    const [friends, received, feed] = await Promise.all([
      fetchFriends(),
      fetchReceivedReactions(),
      fetchFeed({ data: {} }),
    ]);

    return { ...friends, received, feed };
  },
  head: () => ({ meta: [{ title: pageTitle('Amis') }] }),
  component: FriendsPage,
});

function FriendsPage() {
  const { link, friends, received, feed } = Route.useLoaderData();
  const router = useRouter();

  return (
    <AppPage>
      <main className="mx-auto grid w-full max-w-md flex-1 content-start gap-8 px-6 py-10">
        <h1 className="text-4xl leading-none font-display">Tes amis</h1>
        <section aria-label="Tes amis">
          {friends.length === 0 && (
            <p className="text-muted-foreground">
              Personne. Pratique : aucun témoin. Envoie ton lien, si tu l’oses.
            </p>
          )}
          <ul className="divide-y">
            {friends.map(({ id, name }) => (
              <li key={id} className="flex flex-wrap items-center justify-between gap-x-3 py-2">
                <Link
                  to="/amis/$friendId"
                  params={{ friendId: id }}
                  className="min-w-0 font-bold wrap-break-word underline"
                >
                  {name}
                </Link>
                <ConfirmAction
                  trigger={
                    <>
                      Retirer <span className="sr-only">{name}</span>
                    </>
                  }
                  question="Vous ne serez plus amis, ni d’un côté ni de l’autre."
                  cancel="Non, on reste amis"
                  confirm="Oui, retirer"
                  action={async () => {
                    await removeFriend({ data: { friendId: id } });

                    await router.invalidate();
                  }}
                />
              </li>
            ))}
          </ul>
        </section>
        <ReceivedReactions events={received} />
        <Feed firstPage={feed} />
        <section aria-labelledby="invite" className="grid gap-5 border-t pt-6">
          <div>
            <h2 id="invite" className="text-xl font-bold">
              Défie quelqu’un
            </h2>
            <p className="text-muted-foreground">
              Envoie ton lien ou fais scanner le code. Chiche ?
            </p>
          </div>
          <ShareLink key={link} link={link} label="Ton lien" />
          <ConfirmAction
            trigger="Remplacer mon lien"
            question="L’ancien lien ne marchera plus. Tes amis actuels restent."
            cancel="Non, je le garde"
            confirm="Oui, remplacer"
            action={async () => {
              await replaceLink();

              await router.invalidate();
            }}
          />
        </section>
      </main>
    </AppPage>
  );
}
