import { Link, createFileRoute, retainSearchParams } from '@tanstack/react-router';

import { AuthPage } from '@/components/layout/auth-page';
import { SignUpForm } from '@/features/auth/components/sign-up-form';
import { InstallCard } from '@/features/install/components/install-card';
import { pageTitle } from '@/lib/site';
import { InvitationSearchSchema } from '@/schemas/friend';

export const Route = createFileRoute('/inscription')({
  validateSearch: InvitationSearchSchema,
  search: { middlewares: [retainSearchParams(['invitation'])] },
  head: () => ({ meta: [{ title: pageTitle('Inscription') }] }),
  component: SignUpPage,
});

function SignUpPage() {
  const { invitation } = Route.useSearch();

  return (
    <AuthPage
      title="Chiche de t’y tenir ?"
      footer={
        <>
          Déjà un compte ?{' '}
          <Link to="/connexion" className="font-semibold text-foreground underline">
            Se connecter
          </Link>
        </>
      }
      bottom={!invitation && <InstallCard />}
    >
      <SignUpForm invitation={invitation} />
    </AuthPage>
  );
}
