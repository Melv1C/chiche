import { useRouter } from '@tanstack/react-router';
import { useState } from 'react';

import { FormField } from '@/components/form-field';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { useValidatedForm } from '@/components/validated-form';
import { confirmationSent, UNEXPECTED_ERROR } from '@/features/auth/lib/messages';
import { signIn } from '@/lib/auth/client';
import { SignInSchema } from '@/schemas/auth';

import { EmailField } from './email-field';
import { PasswordInput } from './password-input';

const signInError = (error: { code?: string; status: number }, email: string) => {
  if (error.code === 'EMAIL_NOT_VERIFIED') {
    return confirmationSent(email);
  }

  return error.status === 401 ? 'E-mail ou mot de passe incorrect' : UNEXPECTED_ERROR;
};

export function SignInForm() {
  const router = useRouter();
  const [message, setMessage] = useState<string | null>(null);

  const form = useValidatedForm(SignInSchema, async data => {
    const { error } = await signIn.email(data);

    if (error) {
      setMessage(signInError(error, data.email));
    } else {
      await router.navigate({ to: '/' });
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
      <EmailField {...form.field('email')} error={form.fieldError('email')} />
      <FormField id="password" label="Mot de passe" error={form.fieldError('password')}>
        <PasswordInput {...form.field('password')} autoComplete="current-password" />
      </FormField>
      <Button type="submit" size="lg" disabled={form.isPending}>
        Se connecter
      </Button>
    </form>
  );
}
