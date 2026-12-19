import { useNavigate } from '@tanstack/react-router';
import { useState } from 'react';

import { FormField } from '@/components/form-field';
import { RadioField } from '@/components/radio-field';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useValidatedForm } from '@/components/validated-form';
import { UNEXPECTED_ERROR } from '@/features/auth/lib/messages';
import { createGoal } from '@/features/goals/actions/goals';
import { NewGoalSchema } from '@/schemas/goal';

export function NewGoalForm({ seasons }: { seasons: number[] }) {
  const navigate = useNavigate();
  const [hasFailed, setHasFailed] = useState(false);

  const form = useValidatedForm(NewGoalSchema, async data => {
    setHasFailed(false);

    try {
      await createGoal({ data });

      await navigate({ to: '/' });
    } catch {
      setHasFailed(true);
    }

    return {};
  });

  return (
    <form noValidate onSubmit={form.onSubmit} className="grid gap-5">
      {hasFailed && (
        <Alert variant="destructive">
          <AlertDescription>{UNEXPECTED_ERROR}</AlertDescription>
        </Alert>
      )}
      <FormField id="title" label="Ta promesse" error={form.fieldError('title')}>
        <Input {...form.field('title')} placeholder="Faire du sport" autoComplete="off" />
      </FormField>
      <div className="grid grid-cols-2 items-start gap-3">
        <FormField id="target" label="Objectif" error={form.fieldError('target')}>
          <Input {...form.field('target')} type="number" inputMode="numeric" placeholder="3" />
        </FormField>
        <FormField id="unit" label="Unité" error={form.fieldError('unit')}>
          <Input
            {...form.field('unit')}
            placeholder="séances"
            autoCapitalize="none"
            autoComplete="off"
          />
        </FormField>
      </div>
      <RadioField
        name="rhythm"
        legend="À quel rythme ?"
        options={[
          { value: 'daily', label: 'Par jour' },
          { value: 'weekly', label: 'Par semaine' },
          { value: 'yearly', label: 'Sur l’année' },
        ]}
      />
      {seasons.length > 1 && (
        <RadioField
          name="year"
          legend="Pour quelle année ?"
          options={seasons.map((year, index) => ({
            value: year,
            label: index === 0 ? `${year}, dès aujourd’hui` : `${year}, dès le 1er janvier`,
          }))}
        />
      )}
      <RadioField
        name="visibility"
        legend="Qui peut le voir ?"
        options={[
          { value: 'private', label: 'Juste moi' },
          { value: 'public', label: 'Mes amis aussi' },
        ]}
      />
      <Button type="submit" size="lg" disabled={form.isPending}>
        Chiche !
      </Button>
    </form>
  );
}
