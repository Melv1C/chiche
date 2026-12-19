import { Link, createFileRoute } from '@tanstack/react-router';

import { fetchOpenSeasons } from '@/features/goals/actions/goals';
import { NewGoalForm } from '@/features/goals/components/new-goal-form';
import { pageTitle } from '@/lib/site';

export const Route = createFileRoute('/objectifs/nouveau')({
  loader: async () => fetchOpenSeasons(),
  head: () => ({ meta: [{ title: pageTitle('Nouvel objectif') }] }),
  component: NewGoalPage,
});

function NewGoalPage() {
  const seasons = Route.useLoaderData();

  return (
    <main className="mx-auto grid w-full max-w-md gap-6 px-6 py-10">
      <div>
        <h1 className="font-display text-3xl">Chiche de faire quoi ?</h1>
        <p className="mt-2 text-muted-foreground">
          Tu tiens jusqu’au 31 décembre. Après, on fait les comptes.
        </p>
      </div>
      <NewGoalForm seasons={seasons} />
      <Link to="/" className="text-center font-semibold underline">
        Retour à mes objectifs
      </Link>
    </main>
  );
}
