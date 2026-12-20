import { Link, createFileRoute } from '@tanstack/react-router';

import { AuthPage } from '@/components/layout/auth-page';
import { ResetPasswordForm } from '@/features/auth/components/reset-password-form';
import { pageTitle } from '@/lib/site';
import { z } from '@/lib/zod';
import { InvitationSearchSchema } from '@/schemas/friend';

const SearchSchema = InvitationSearchSchema.extend({ token: z.string().max(200).optional() });

export const Route = createFileRoute('/reinitialiser-mot-de-passe')({
  validateSearch: SearchSchema,
  head: () => ({ meta: [{ title: pageTitle('Nouveau mot de passe') }] }),
  component: ResetPasswordPage,
});

function ResetPasswordPage() {
  const { token } = Route.useSearch();

  return (
    <AuthPage
      title="Nouveau mot de passe"
      footer={
        <Link to="/mot-de-passe-oublie" className="font-semibold text-foreground underline">
          Demander un nouveau lien
        </Link>
      }
    >
      <ResetPasswordForm token={token} />
    </AuthPage>
  );
}
