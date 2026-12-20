import { Link, createFileRoute } from '@tanstack/react-router';

import { fetchToday } from '@/features/goals/actions/challenges';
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
    <main className="mx-auto grid w-full max-w-md gap-6 px-6 py-10">
      <div>
        <h1 className="font-display text-3xl">Chiche de tenir jusqu’au bout ?</h1>
        <p className="mt-2 text-muted-foreground">
          Un effort par jour ou par semaine, de plus en plus dur ou tiré au sort. Ce qui est raté
          reste raté, mais le défi continue.
        </p>
      </div>
      <NewChallengeForm today={today} />
      <Link to="/" className="text-center font-semibold underline">
        Retour à mes objectifs
      </Link>
    </main>
  );
}
