import { Link, createFileRoute, retainSearchParams } from '@tanstack/react-router';

import { AuthPage } from '@/components/layout/auth-page';
import { SignInForm } from '@/features/auth/components/sign-in-form';
import { InstallCard } from '@/features/install/components/install-card';
import { pageTitle } from '@/lib/site';
import { InvitationSearchSchema } from '@/schemas/friend';

export const Route = createFileRoute('/connexion')({
  validateSearch: InvitationSearchSchema,
  search: { middlewares: [retainSearchParams(['invitation'])] },
  head: () => ({ meta: [{ title: pageTitle('Connexion') }] }),
  component: SignInPage,
});

function SignInPage() {
  const { invitation } = Route.useSearch();

  return (
    <AuthPage
      title="Te revoilà, chiche ?"
      footer={
        <>
          <Link to="/inscription" className="font-semibold text-foreground underline">
            Créer un compte
          </Link>{' '}
          ou{' '}
          <Link to="/mot-de-passe-oublie" className="font-semibold text-foreground underline">
            Mot de passe oublié ?
          </Link>
        </>
      }
      bottom={!invitation && <InstallCard />}
    >
      <SignInForm invitation={invitation} />
    </AuthPage>
  );
}
