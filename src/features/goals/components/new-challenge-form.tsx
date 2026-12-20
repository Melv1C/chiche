import { useNavigate } from '@tanstack/react-router';
import { Fragment, useState } from 'react';

import { Failure } from '@/components/failure';
import { FormField } from '@/components/form-field';
import { RadioField } from '@/components/radio-field';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useValidatedForm } from '@/components/validated-form';
import { useAnnounceBadges } from '@/features/badges/lib/use-announce-badges';
import { createChallenge } from '@/features/goals/actions/challenges';
import { challengePreview } from '@/features/goals/lib/challenge';
import { addDays } from '@/features/goals/lib/season';
import { ChallengePlanSchema, NewChallengeSchema } from '@/schemas/challenge';

import { VisibilityField } from './visibility-field';

const previewText = (values: Record<string, unknown>) => {
  const plan = ChallengePlanSchema.safeParse(values);

  if (!plan.success) {
    return 'Complète le défi pour voir ce qui t’attend.';
  }

  const unit = typeof values.unit === 'string' ? values.unit.trim() : '';

  const rangeText = (first: number, last: number) =>
    first === last
      ? `${`${first} ${unit}`.trim()} par jour.`
      : `${`De ${first} à ${last} ${unit}`.trim()}.`;

  if (plan.data.model === 'random') {
    return rangeText(plan.data.min, plan.data.max);
  }

  const { first, last, total } = challengePreview(plan.data);

  return `${rangeText(first, last)} ${total} au total.`;
};

export function NewChallengeForm({ today }: { today: string }) {
  const navigate = useNavigate();
  const announceBadges = useAnnounceBadges();
  const [hasFailed, setHasFailed] = useState(false);

  const defaults = {
    startDate: today,
    endDate: addDays(today, 29),
    model: 'increasing',
    amount: 1,
    step: 1,
    every: 'day',
    min: 5,
    max: 20,
    restDays: 'no',
  };

  const [values, setValues] = useState<Record<string, unknown>>(defaults);

  const form = useValidatedForm(NewChallengeSchema, async data => {
    setHasFailed(false);

    try {
      announceBadges(await createChallenge({ data }));

      await navigate({ to: '/' });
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
        setValues({ ...defaults, ...Object.fromEntries(new FormData(event.currentTarget)) });
      }}
      className="grid gap-5"
    >
      <FormField id="title" label="Ton défi" error={form.fieldError('title')}>
        <Input {...form.field('title')} placeholder="Faire des pompes" autoComplete="off" />
      </FormField>
      <FormField id="unit" label="Unité" error={form.fieldError('unit')}>
        <Input
          {...form.field('unit')}
          placeholder="pompes"
          autoCapitalize="none"
          autoComplete="off"
        />
      </FormField>
      <div className="grid grid-cols-2 items-start gap-3">
        <FormField id="startDate" label="Premier jour" error={form.fieldError('startDate')}>
          <Input
            {...form.field('startDate')}
            type="date"
            min={today}
            defaultValue={defaults.startDate}
          />
        </FormField>
        <FormField id="endDate" label="Dernier jour" error={form.fieldError('endDate')}>
          <Input
            {...form.field('endDate')}
            type="date"
            min={today}
            defaultValue={defaults.endDate}
          />
        </FormField>
      </div>
      <RadioField
        name="model"
        legend="Quel genre de défi ?"
        options={[
          { value: 'increasing', label: 'De plus en plus' },
          { value: 'random', label: 'Au hasard' },
        ]}
      />
      {values.model === 'random' ? (
        <Fragment key="random">
          <div className="grid grid-cols-2 items-start gap-3">
            <FormField id="min" label="Minimum" error={form.fieldError('min')}>
              <Input
                {...form.field('min')}
                type="number"
                inputMode="numeric"
                defaultValue={defaults.min}
              />
            </FormField>
            <FormField id="max" label="Maximum" error={form.fieldError('max')}>
              <Input
                {...form.field('max')}
                type="number"
                inputMode="numeric"
                defaultValue={defaults.max}
              />
            </FormField>
          </div>
          <p className="text-sm text-muted-foreground">
            L’effort de chaque jour est tiré au sort. Tu le découvres le jour même.
          </p>
          <RadioField
            name="restDays"
            legend="Des jours de repos ?"
            options={[
              { value: 'no', label: 'Non' },
              { value: 'yes', label: 'Un jour sur quatre' },
            ]}
          />
        </Fragment>
      ) : (
        <Fragment key="increasing">
          <div className="grid grid-cols-2 items-start gap-3">
            <FormField id="amount" label="Quantité au départ" error={form.fieldError('amount')}>
              <Input
                {...form.field('amount')}
                type="number"
                inputMode="numeric"
                defaultValue={defaults.amount}
              />
            </FormField>
            <FormField id="step" label="Augmentation" error={form.fieldError('step')}>
              <Input
                {...form.field('step')}
                type="number"
                inputMode="numeric"
                defaultValue={defaults.step}
              />
            </FormField>
          </div>
          <RadioField
            name="every"
            legend="Ça augmente quand ?"
            options={[
              { value: 'day', label: 'Chaque jour' },
              { value: 'week', label: 'Chaque semaine' },
              { value: 'month', label: 'Chaque mois' },
            ]}
          />
        </Fragment>
      )}
      <VisibilityField />
      <p aria-live="polite" className="font-semibold wrap-break-word">
        {previewText(values)}
      </p>
      {hasFailed && <Failure />}
      <Button type="submit" size="lg" disabled={form.isPending}>
        Chiche !
      </Button>
    </form>
  );
}
