import { Link, createFileRoute } from '@tanstack/react-router';

import { AuthPage } from '@/components/layout/auth-page';
import { SignInForm } from '@/features/auth/components/sign-in-form';
import { pageTitle } from '@/lib/site';

export const Route = createFileRoute('/connexion')({
  head: () => ({ meta: [{ title: pageTitle('Connexion') }] }),
  component: SignInPage,
});

function SignInPage() {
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
    >
      <SignInForm />
    </AuthPage>
  );
}
