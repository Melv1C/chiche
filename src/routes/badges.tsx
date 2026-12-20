import { createFileRoute } from '@tanstack/react-router';

import { AppPage } from '@/components/layout/app-page';
import { fetchBadges } from '@/features/badges/actions/badges';
import { Medal } from '@/features/badges/components/medal';
import { pageTitle } from '@/lib/site';

export const Route = createFileRoute('/badges')({
  preloadStaleTime: 0,
  loader: async () => fetchBadges(),
  head: () => ({ meta: [{ title: pageTitle('Badges') }] }),
  component: BadgesPage,
});

function BadgesPage() {
  const { unlocked, locked, secretsLeft } = Route.useLoaderData();

  return (
    <AppPage>
      <main className="mx-auto grid w-full max-w-md flex-1 content-start gap-8 px-6 py-10">
        <h1 className="font-display text-3xl">Tes badges</h1>
        <BadgeList
          title="Débloqués"
          badges={unlocked}
          look="unlocked"
          empty="Aucun. Au moins, c’est facile à ranger."
        />
        <BadgeList
          title="À débloquer"
          badges={locked}
          look="locked"
          empty="Plus rien. Tu m’agaces."
        />
        {secretsLeft > 0 && (
          <section aria-label="Badges secrets" className="flex items-center gap-4">
            <Medal mark="?" look="secret" />
            <p>
              <span className="font-bold">
                Encore {secretsLeft} {secretsLeft > 1 ? 'badges secrets' : 'badge secret'}.
              </span>{' '}
              Non, je ne dirai rien.
            </p>
          </section>
        )}
      </main>
    </AppPage>
  );
}

function BadgeList({
  title,
  badges,
  look,
  empty,
}: {
  title: string;
  badges: { id: string; name: string; mark: string; description: string }[];
  look: 'unlocked' | 'locked';
  empty: string;
}) {
  return (
    <section aria-label={title} className="grid gap-4">
      <h2 className="text-xl font-bold">{title}</h2>
      {badges.length === 0 && <p className="text-muted-foreground">{empty}</p>}
      <ul className="grid gap-5">
        {badges.map(({ id, name, mark, description }) => (
          <li key={id} className="flex items-center gap-4">
            <Medal mark={mark} look={look} />
            <div className="min-w-0">
              <h3 className="font-bold">{name}</h3>
              <p className="text-muted-foreground">{description}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
