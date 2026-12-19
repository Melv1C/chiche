import { createFileRoute, redirect, useRouter } from '@tanstack/react-router';

import { Button } from '@/components/ui/button';
import { signOut } from '@/lib/auth/client';
import { fetchCurrentUser } from '@/lib/auth/functions';

export const Route = createFileRoute('/')({
  loader: async () => {
    const user = await fetchCurrentUser();

    if (!user) {
      throw redirect({ to: '/connexion' });
    }

    return user;
  },
  component: HomePage,
});

function HomePage() {
  const { name } = Route.useLoaderData();
  const router = useRouter();

  const leave = async () => {
    await signOut();

    await router.invalidate();
  };

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-6 px-6 text-center">
      <img src="/chiche.svg" alt="" width={200} height={210} />
      <h1 className="font-display text-3xl">Salut {name}. Tes résolutions arrivent.</h1>
      <Button
        variant="outline"
        onClick={() => {
          void leave();
        }}
      >
        Se déconnecter
      </Button>
    </main>
  );
}
