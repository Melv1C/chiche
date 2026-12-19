import { useRouter } from '@tanstack/react-router';
import { useState } from 'react';

import { FormField } from '@/components/form-field';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { useValidatedForm } from '@/components/validated-form';
import { UNEXPECTED_ERROR } from '@/features/auth/lib/messages';
import { resetPassword } from '@/lib/auth/client';
import { ResetPasswordSchema } from '@/schemas/auth';

import { PasswordInput } from './password-input';

const INVALID_LINK = 'Ce lien n’est plus valable. Demandes-en un nouveau.';

/** Set a new password from the token of a reset email, then go and sign in with it. */
export function ResetPasswordForm({ token }: { token: string | undefined }) {
  const router = useRouter();
  const [message, setMessage] = useState(token ? null : INVALID_LINK);

  const form = useValidatedForm(ResetPasswordSchema, async ({ password }) => {
    const { error } = await resetPassword({ newPassword: password, token });

    if (error) {
      setMessage(error.code === 'INVALID_TOKEN' ? INVALID_LINK : UNEXPECTED_ERROR);
    } else {
      await router.navigate({ to: '/connexion' });
    }

    return {};
  });

  return (
    <form noValidate onSubmit={form.onSubmit} className="grid gap-4">
      {message && (
        <Alert>
          <AlertDescription>{message}</AlertDescription>
        </Alert>
      )}
      <FormField id="password" label="Nouveau mot de passe" error={form.fieldError('password')}>
        <PasswordInput {...form.field('password')} autoComplete="new-password" />
      </FormField>
      <Button type="submit" size="lg" disabled={form.isPending || !token}>
        Changer le mot de passe
      </Button>
    </form>
  );
}
