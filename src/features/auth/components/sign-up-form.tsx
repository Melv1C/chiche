import { useState } from 'react';

import { FormField } from '@/components/form-field';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useValidatedForm } from '@/components/validated-form';
import { landingPath } from '@/features/auth/lib/landing-path';
import { confirmationSent, UNEXPECTED_ERROR } from '@/features/auth/lib/messages';
import { signUp } from '@/lib/auth/client';
import { SignUpSchema } from '@/schemas/auth';

import { EmailField } from './email-field';
import { PasswordInput } from './password-input';

export function SignUpForm({ invitation }: { invitation: string | undefined }) {
  const [message, setMessage] = useState<string | null>(null);

  const form = useValidatedForm(SignUpSchema, async data => {
    const { error } = await signUp.email({ ...data, callbackURL: landingPath(invitation) });

    // WARNING: an address that already has an account also succeeds, so the answer tells nobody who has one
    setMessage(error ? UNEXPECTED_ERROR : confirmationSent(data.email));

    return {};
  });

  return (
    <form noValidate onSubmit={form.onSubmit} className="grid gap-4">
      {message && (
        <Alert>
          <AlertDescription>{message}</AlertDescription>
        </Alert>
      )}
      <FormField id="name" label="Prénom" error={form.fieldError('name')}>
        <Input {...form.field('name')} autoComplete="given-name" />
      </FormField>
      <EmailField {...form.field('email')} error={form.fieldError('email')} />
      <FormField id="password" label="Mot de passe" error={form.fieldError('password')}>
        <PasswordInput {...form.field('password')} autoComplete="new-password" />
      </FormField>
      <Button type="submit" size="lg" disabled={form.isPending}>
        Créer mon compte
      </Button>
    </form>
  );
}
