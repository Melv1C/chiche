import { createFileRoute } from '@tanstack/react-router';

import { AppPage } from '@/components/layout/app-page';
import { fetchToday } from '@/features/goals/actions/challenges';
import { KindTabs } from '@/features/goals/components/kind-tabs';
import { NewChallengeForm } from '@/features/goals/components/new-challenge-form';
import { pageTitle } from '@/lib/site';

export const Route = createFileRoute('/defis/nouveau')({
  loader: async () => fetchToday(),
  head: () => ({ meta: [{ title: pageTitle('Nouveau défi') }] }),
  component: NewChallengePage,
});

function NewChallengePage() {
  const today = Route.useLoaderData();

  return (
    <AppPage>
      <main className="mx-auto grid w-full max-w-md flex-1 content-start gap-6 px-6 py-8">
        <KindTabs />
        <div>
          <h1 className="text-4xl leading-none font-display">Chiche de tenir jusqu’au bout ?</h1>
          <p className="mt-2 text-muted-foreground">
            Un effort par jour ou par semaine, de plus en plus dur ou tiré au sort. Ce qui est raté
            reste raté, mais le défi continue.
          </p>
        </div>
        <NewChallengeForm today={today} />
      </main>
    </AppPage>
  );
}
