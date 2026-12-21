import { Link, createFileRoute } from '@tanstack/react-router';

import { fetchWrapped } from '@/features/wrapped/actions/wrapped';
import { WrappedImage } from '@/features/wrapped/components/wrapped-image';
import { wrappedName } from '@/features/wrapped/lib/labels';
import { pageTitle } from '@/lib/site';

export const Route = createFileRoute('/bilan')({
  preloadStaleTime: 0,
  loader: async () => fetchWrapped(),
  head: () => ({ meta: [{ title: pageTitle('Bilan du mois') }] }),
  component: WrappedPage,
});

function WrappedPage() {
  const wrapped = Route.useLoaderData();

  return (
    <main className="mx-auto grid w-full max-w-md gap-6 px-6 py-10">
      <div>
        <h1 className="font-display text-3xl">Ton {wrappedName(wrapped.month)}</h1>
        <p className="mt-2 text-muted-foreground">
          Seuls tes objectifs publics y sont. Les autres restent entre nous.
        </p>
      </div>
      <WrappedImage wrapped={wrapped} />
      <Link to="/" className="text-center font-semibold underline">
        Retour à mes objectifs
      </Link>
    </main>
  );
}
