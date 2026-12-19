import { Link, createFileRoute, useRouter } from '@tanstack/react-router';
import { useEffect } from 'react';

import { Button } from '@/components/ui/button';
import { fetchHome } from '@/features/goals/actions/goals';
import { GoalCard } from '@/features/goals/components/goal-card';
import { brusselsDay } from '@/features/goals/lib/season';
import { signOut } from '@/lib/auth/client';

export const Route = createFileRoute('/')({
  preloadStaleTime: 0,
  loader: async () => fetchHome(),
  component: HomePage,
});

function HomePage() {
  const { name, today, goals } = Route.useLoaderData();
  const router = useRouter();

  useEffect(() => {
    const refreshOnNewDay = () => {
      if (document.visibilityState === 'visible' && brusselsDay(new Date()) !== today) {
        void router.invalidate();
      }
    };

    document.addEventListener('visibilitychange', refreshOnNewDay);

    return () => document.removeEventListener('visibilitychange', refreshOnNewDay);
  }, [router, today]);

  const leave = async () => {
    await signOut();

    await router.invalidate();
  };

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col gap-6 px-6 py-10">
      <h1 className="font-display text-3xl">Salut {name}</h1>
      {goals.length === 0 ? (
        <div className="grid justify-items-center gap-5 py-6 text-center">
          <img src="/chiche.svg" alt="" width={200} height={210} />
          <p className="text-lg">Aucun objectif. Pratique : rien à rater.</p>
          <Button asChild size="lg">
            <Link to="/objectifs/nouveau">Créer mon premier objectif</Link>
          </Button>
        </div>
      ) : (
        <>
          <ul className="divide-y">
            {goals.map(goal => (
              <GoalCard key={`${goal.id} ${today}`} goal={goal} />
            ))}
          </ul>
          <Button asChild variant="outline" size="lg">
            <Link to="/objectifs/nouveau">Ajouter un objectif</Link>
          </Button>
        </>
      )}
      <Button
        variant="link-muted"
        className="mt-auto"
        onClick={() => {
          void leave();
        }}
      >
        Se déconnecter
      </Button>
    </main>
  );
}
