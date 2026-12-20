import { useNavigate } from '@tanstack/react-router';
import { useState } from 'react';

import { FormField } from '@/components/form-field';
import { RadioField } from '@/components/radio-field';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useValidatedForm } from '@/components/validated-form';
import { UNEXPECTED_ERROR } from '@/features/auth/lib/messages';
import { useAnnounceBadges } from '@/features/badges/lib/use-announce-badges';
import { createGoal } from '@/features/goals/actions/goals';
import { NewGoalSchema } from '@/schemas/goal';

import { MembershipField } from './membership-field';
import { VisibilityField } from './visibility-field';

export function NewGoalForm({ seasons }: { seasons: number[] }) {
  const navigate = useNavigate();
  const announceBadges = useAnnounceBadges();
  const [hasFailed, setHasFailed] = useState(false);
  const [isGroup, setIsGroup] = useState(false);
  const [isYearly, setIsYearly] = useState(false);

  const form = useValidatedForm(NewGoalSchema, async data => {
    setHasFailed(false);

    try {
      const { goalId, badges } = await createGoal({ data });

      announceBadges(badges);

      await (data.membership === 'group'
        ? navigate({ to: '/objectifs/$goalId', params: { goalId } })
        : navigate({ to: '/' }));
    } catch {
      setHasFailed(true);
    }

    return {};
  });

  return (
    <form
      noValidate
      onSubmit={form.onSubmit}
      onChange={event => {
        const data = new FormData(event.currentTarget);

        setIsGroup(data.get('membership') === 'group');

        setIsYearly(data.get('rhythm') === 'yearly');
      }}
      className="grid gap-5"
    >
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
      <MembershipField />
      {isGroup && isYearly && (
        <RadioField
          name="progress"
          legend="Comment on compte ?"
          options={[
            { value: 'own', label: 'Chacun sa progression' },
            { value: 'shared', label: 'Un total commun' },
          ]}
        />
      )}
      <VisibilityField isGroup={isGroup} />
      <Button type="submit" size="lg" disabled={form.isPending}>
        Chiche !
      </Button>
    </form>
  );
}
