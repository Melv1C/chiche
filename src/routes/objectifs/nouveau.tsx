import { Link, createFileRoute } from '@tanstack/react-router';

import { fetchToday } from '@/features/goals/actions/challenges';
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
    <main className="mx-auto grid w-full max-w-md gap-6 px-6 py-10">
      <div>
        <h1 className="font-display text-3xl">Chiche de faire quoi ?</h1>
        <p className="mt-2 text-muted-foreground">
          Tu tiens jusqu’au bout. Après, on fait les comptes.
        </p>
      </div>
      <NewGoalForm today={today} />
      <Link to="/" preload={false} className="text-center font-semibold underline">
        Retour à mes objectifs
      </Link>
    </main>
  );
}
