import { Link, createFileRoute } from '@tanstack/react-router';

import { AuthPage } from '@/components/layout/auth-page';
import { SignUpForm } from '@/features/auth/components/sign-up-form';
import { pageTitle } from '@/lib/site';

export const Route = createFileRoute('/inscription')({
  head: () => ({ meta: [{ title: pageTitle('Inscription') }] }),
  component: SignUpPage,
});

function SignUpPage() {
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
    >
      <SignUpForm />
    </AuthPage>
  );
}
