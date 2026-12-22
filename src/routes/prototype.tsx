import { createFileRoute, notFound } from '@tanstack/react-router';

import { Prototype } from '@/features/prototype/prototype';

/** PROTOTYPE, throwaway: five redesigns of the app, on `?variant=A` to `E`. Not served in production. */
export const Route = createFileRoute('/prototype')({
  validateSearch: (search: Record<string, unknown>): { variant?: string } => ({
    variant: typeof search.variant === 'string' ? search.variant : undefined,
  }),
  beforeLoad: () => {
    if (!import.meta.env.DEV) {
      throw notFound();
    }
  },
  component: PrototypePage,
});

function PrototypePage() {
  const { variant } = Route.useSearch();
  const navigate = Route.useNavigate();

  return (
    <Prototype
      variant={variant}
      onChange={next => {
        void navigate({ search: { variant: next }, replace: true });
      }}
    />
  );
}
