import { useState } from 'react';

import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { useValidatedForm } from '@/components/validated-form';
import { UNEXPECTED_ERROR } from '@/features/auth/lib/messages';
import { requestPasswordReset } from '@/lib/auth/client';
import { ForgotPasswordSchema } from '@/schemas/auth';

import { EmailField } from './email-field';

/** Ask for a reset link. The answer is the same whether or not an account exists. */
export function ForgotPasswordForm({ invitation }: { invitation: string | undefined }) {
  const [message, setMessage] = useState<string | null>(null);

  const form = useValidatedForm(ForgotPasswordSchema, async ({ email }) => {
    const { error } = await requestPasswordReset({
      email,
      redirectTo: `/reinitialiser-mot-de-passe${invitation ? `?invitation=${invitation}` : ''}`,
    });

    setMessage(
      error
        ? UNEXPECTED_ERROR
        : 'Si un compte existe pour cette adresse, tu vas recevoir un e-mail.',
    );

    return {};
  });

  return (
    <form noValidate onSubmit={form.onSubmit} className="grid gap-4">
      {message && (
        <Alert>
          <AlertDescription>{message}</AlertDescription>
        </Alert>
      )}
      <EmailField {...form.field('email')} error={form.fieldError('email')} />
      <Button type="submit" size="lg" disabled={form.isPending}>
        Envoyer le lien
      </Button>
    </form>
  );
}
