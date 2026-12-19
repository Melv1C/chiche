import { Link, createFileRoute } from '@tanstack/react-router';

import { AuthPage } from '@/components/layout/auth-page';
import { ForgotPasswordForm } from '@/features/auth/components/forgot-password-form';
import { pageTitle } from '@/lib/site';

export const Route = createFileRoute('/mot-de-passe-oublie')({
  head: () => ({ meta: [{ title: pageTitle('Mot de passe oublié') }] }),
  component: ForgotPasswordPage,
});

function ForgotPasswordPage() {
  return (
    <AuthPage
      title="Mot de passe oublié"
      footer={
        <Link to="/connexion" className="font-semibold text-foreground underline">
          Retour à la connexion
        </Link>
      }
    >
      <ForgotPasswordForm />
    </AuthPage>
  );
}
