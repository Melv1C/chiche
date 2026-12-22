import { createFileRoute } from '@tanstack/react-router';

import { AppPage } from '@/components/layout/app-page';
import { fetchToday } from '@/features/goals/actions/challenges';
import { KindTabs } from '@/features/goals/components/kind-tabs';
import { NewGoalForm } from '@/features/goals/components/new-goal-form';
import { pageTitle } from '@/lib/site';

export const Route = createFileRoute('/objectifs/nouveau')({
  loader: async () => fetchToday(),
  head: () => ({ meta: [{ title: pageTitle('Nouvel objectif') }] }),
  component: NewGoalPage,
});

function NewGoalPage() {
  const today = Route.useLoaderData();

  return (
    <AppPage>
      <main className="mx-auto grid w-full max-w-md flex-1 content-start gap-6 px-6 py-8">
        <KindTabs />
        <div>
          <h1 className="text-4xl leading-none font-display">Chiche de faire quoi ?</h1>
          <p className="mt-2 text-muted-foreground">
            Tu tiens jusqu’au bout. Après, on fait les comptes.
          </p>
        </div>
        <NewGoalForm today={today} />
      </main>
    </AppPage>
  );
}
