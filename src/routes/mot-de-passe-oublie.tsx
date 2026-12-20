import { Link, createFileRoute, retainSearchParams } from '@tanstack/react-router';

import { AuthPage } from '@/components/layout/auth-page';
import { ForgotPasswordForm } from '@/features/auth/components/forgot-password-form';
import { pageTitle } from '@/lib/site';
import { InvitationSearchSchema } from '@/schemas/friend';

export const Route = createFileRoute('/mot-de-passe-oublie')({
  validateSearch: InvitationSearchSchema,
  search: { middlewares: [retainSearchParams(['invitation'])] },
  head: () => ({ meta: [{ title: pageTitle('Mot de passe oublié') }] }),
  component: ForgotPasswordPage,
});

function ForgotPasswordPage() {
  const { invitation } = Route.useSearch();

  return (
    <AuthPage
      title="Mot de passe oublié"
      footer={
        <Link to="/connexion" className="font-semibold text-foreground underline">
          Retour à la connexion
        </Link>
      }
    >
      <ForgotPasswordForm invitation={invitation} />
    </AuthPage>
  );
}
