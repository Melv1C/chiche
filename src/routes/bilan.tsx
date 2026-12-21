import { Link, createFileRoute } from '@tanstack/react-router';

import { fetchWrapped } from '@/features/wrapped/actions/wrapped';
import { WrappedImage } from '@/features/wrapped/components/wrapped-image';
import { PRIVATE_MARK, wrappedName } from '@/features/wrapped/lib/labels';
import { pageTitle } from '@/lib/site';

export const Route = createFileRoute('/bilan')({
  preloadStaleTime: 0,
  loader: async () => fetchWrapped(),
  head: () => ({ meta: [{ title: pageTitle('Bilan du mois') }] }),
  component: WrappedPage,
});

function WrappedPage() {
  const { month, toShare, complete } = Route.useLoaderData();

  return (
    <main className="mx-auto grid w-full max-w-md gap-6 px-6 py-10">
      <h1 className="font-display text-3xl">Ton {wrappedName(month)}</h1>
      {toShare && (
        <section aria-labelledby="to-share" className="grid gap-6">
          <div>
            <h2 id="to-share" className="text-xl font-bold">
              À partager
            </h2>
            <p className="text-muted-foreground">
              Seuls tes objectifs publics y sont. Les autres restent entre nous.
            </p>
          </div>
          <WrappedImage wrapped={toShare} />
        </section>
      )}
      {complete && (
        <section aria-labelledby="complete" className="grid gap-6">
          <div>
            <h2 id="complete" className="text-xl font-bold">
              {PRIVATE_MARK}
            </h2>
            <p className="text-muted-foreground">
              Tous tes objectifs y sont, même les privés. À garder pour toi.
            </p>
          </div>
          <WrappedImage wrapped={complete} isComplete />
        </section>
      )}
      <Link to="/" className="text-center font-semibold underline">
        Retour à mes objectifs
      </Link>
    </main>
  );
}
