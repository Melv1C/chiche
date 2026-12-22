import { createFileRoute, useRouter } from '@tanstack/react-router';
import { useState } from 'react';

import { Failure } from '@/components/failure';
import { FormField } from '@/components/form-field';
import { AppPage } from '@/components/layout/app-page';
import { Button } from '@/components/ui/button';
import { NativeSelect } from '@/components/ui/native-select';
import { useValidatedForm } from '@/components/validated-form';
import {
  fetchReminderSettings,
  saveReminderTime,
} from '@/features/reminders/actions/reminder-time';
import { forgetDevice, useReminderStatus } from '@/features/reminders/lib/use-reminder-card';
import { signOut } from '@/lib/auth/client';
import { pageTitle } from '@/lib/site';
import { REMINDER_TIMES, ReminderTimeSchema } from '@/schemas/reminder';

export const Route = createFileRoute('/reglages')({
  loader: async () => fetchReminderSettings(),
  head: () => ({ meta: [{ title: pageTitle('Réglages') }] }),
  component: SettingsPage,
});

function SettingsPage() {
  return (
    <AppPage>
      <main className="mx-auto grid w-full max-w-md flex-1 content-start gap-8 px-6 py-10">
        <h1 className="text-4xl leading-none font-display">Réglages</h1>
        <section aria-labelledby="reminder" className="grid gap-5">
          <h2 id="reminder" className="text-xl font-bold">
            Rappel du soir
          </h2>
          <TimeForm />
          <ThisDevice />
        </section>
        <SignOutButton />
      </main>
    </AppPage>
  );
}

function TimeForm() {
  const { time } = Route.useLoaderData();
  const [result, setResult] = useState<'saved' | 'failed' | null>(null);

  const form = useValidatedForm(ReminderTimeSchema, async data => {
    try {
      await saveReminderTime({ data });

      setResult('saved');
    } catch {
      setResult('failed');
    }

    return {};
  });

  return (
    <form noValidate onSubmit={form.onSubmit} className="grid gap-3">
      <FormField id="time" label="Heure du rappel" error={form.fieldError('time')}>
        <NativeSelect
          {...form.field('time')}
          defaultValue={time}
          onChange={() => {
            setResult(null);
          }}
        >
          {REMINDER_TIMES.map(quarter => (
            <option key={quarter} value={quarter}>
              {quarter.replace(':', ' h ')}
            </option>
          ))}
        </NativeSelect>
      </FormField>
      <p className="text-sm text-muted-foreground">Heure de Bruxelles, sur tous tes appareils.</p>
      {result === 'failed' && <Failure />}
      <p aria-live="polite" className="text-sm">
        {result === 'saved' && 'C’est noté.'}
      </p>
      <Button type="submit" variant="outline" disabled={form.isPending}>
        Enregistrer
      </Button>
    </form>
  );
}

const STATUS_TEXT = {
  install: 'Installe d’abord Chiche sur ton écran d’accueil. Ensuite, je pourrai te relancer.',
  unsupported: 'Cet appareil ne peut pas recevoir mes rappels.',
  denied:
    'Tu as bloqué mes notifications. Pour les autoriser, ouvre les réglages de ton appareil et permets les notifications de Chiche.',
  on: 'Activé sur cet appareil.',
  off: 'Désactivé sur cet appareil.',
};

function ThisDevice() {
  const { pushKey } = Route.useLoaderData();
  const { status, activate, deactivate } = useReminderStatus(pushKey);

  if (!status) {
    return null;
  }

  return (
    <div className="grid gap-3">
      <p>{STATUS_TEXT[status]}</p>
      {status === 'off' && (
        <Button
          onClick={() => {
            void activate();
          }}
        >
          Activer
        </Button>
      )}
      {status === 'on' && (
        <Button
          variant="outline"
          onClick={() => {
            void deactivate();
          }}
        >
          Désactiver
        </Button>
      )}
    </div>
  );
}

function SignOutButton() {
  const router = useRouter();

  const leave = async () => {
    await forgetDevice();

    await signOut();

    await router.invalidate();
  };

  return (
    <Button
      variant="outline"
      size="lg"
      onClick={() => {
        void leave();
      }}
    >
      Se déconnecter
    </Button>
  );
}
