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
import { addDays, seasonsOpenOn } from '@/features/goals/lib/season';
import { CreateGoalSchema } from '@/schemas/new-goal';

import { MembershipField } from './membership-field';
import { VisibilityField } from './visibility-field';

export function NewGoalForm({ today }: { today: string }) {
  const navigate = useNavigate();
  const announceBadges = useAnnounceBadges();
  const [hasFailed, setHasFailed] = useState(false);
  const [values, setValues] = useState<Record<string, unknown>>({});

  const seasons = seasonsOpenOn(today);
  const isLimit = values.direction === 'less';
  const isGroup = values.membership === 'group';
  const canShare = !isLimit && isGroup && values.rhythm === 'yearly';
  const isShared = canShare && values.progress === 'shared';
  const hasDates = isShared && values.period === 'dates';

  const form = useValidatedForm(CreateGoalSchema, async data => {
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
        setValues(Object.fromEntries(new FormData(event.currentTarget)));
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
      <RadioField
        name="direction"
        legend="Tu vises"
        options={[
          { value: 'more', label: 'Au moins' },
          { value: 'less', label: 'Au plus' },
        ]}
      />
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
          { value: 'monthly', label: 'Par mois' },
          { value: 'yearly', label: 'Sur l’année' },
        ]}
      />
      {seasons.length > 1 && !hasDates && (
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
      {canShare && (
        <RadioField
          name="progress"
          legend="Comment on compte ?"
          options={[
            { value: 'own', label: 'Chacun sa progression' },
            { value: 'shared', label: 'Un total commun' },
          ]}
        />
      )}
      {isShared && (
        <RadioField
          name="period"
          legend="Sur quelle période ?"
          options={[
            { value: 'year', label: 'Toute l’année' },
            { value: 'dates', label: 'Entre deux dates' },
          ]}
        />
      )}
      {hasDates && (
        <div className="grid grid-cols-2 items-start gap-3">
          <FormField id="startDate" label="Premier jour" error={form.fieldError('startDate')}>
            <Input {...form.field('startDate')} type="date" min={today} defaultValue={today} />
          </FormField>
          <FormField id="endDate" label="Dernier jour" error={form.fieldError('endDate')}>
            <Input
              {...form.field('endDate')}
              type="date"
              min={today}
              defaultValue={addDays(today, 29)}
            />
          </FormField>
        </div>
      )}
      <VisibilityField isGroup={isGroup} />
      <Button type="submit" size="lg" disabled={form.isPending}>
        Chiche !
      </Button>
    </form>
  );
}
