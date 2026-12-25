import { useNavigate } from '@tanstack/react-router';
import { Fragment, useState, type ComponentProps } from 'react';

import { Failure } from '@/components/failure';
import { FormField } from '@/components/form-field';
import { RadioField } from '@/components/radio-field';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { NativeSelect } from '@/components/ui/native-select';
import { useValidatedForm } from '@/components/validated-form';
import { useAnnounceBadges } from '@/features/badges/lib/use-announce-badges';
import { createChallenge } from '@/features/goals/actions/challenges';
import { challengePreview } from '@/features/goals/lib/challenge';
import { challengeSundays, nextMondays } from '@/features/goals/lib/challenge-weeks';
import { REST_INTERVALS } from '@/features/goals/lib/random-targets';
import { addDays } from '@/features/goals/lib/season';
import { ChallengePlanSchema, NewChallengeSchema } from '@/schemas/challenge';

import { MembershipField } from './membership-field';
import { VisibilityField } from './visibility-field';

const previewText = (values: Record<string, unknown>) => {
  const plan = ChallengePlanSchema.safeParse(values);

  if (!plan.success) {
    return 'Complète le défi pour voir ce qui t’attend.';
  }

  const unit = typeof values.unit === 'string' ? values.unit.trim() : '';

  const rangeText = (first: number, last: number) =>
    first === last
      ? `${`${first} ${unit}`.trim()} par ${plan.data.rhythm === 'weekly' ? 'semaine' : 'jour'}.`
      : `${`De ${first} à ${last} ${unit}`.trim()}.`;

  if (plan.data.model === 'random') {
    return rangeText(plan.data.min, plan.data.max);
  }

  const { first, last, total } = challengePreview(plan.data);

  return `${rangeText(first, last)} ${total} au total.`;
};

const restLabel = (interval: number) => {
  if (interval === 0) {
    return 'Non';
  }

  return interval === 7 ? 'Un jour par semaine' : `Un jour sur ${interval}`;
};

const weeklyValues = <T extends { startDate: string; endDate: string; every: string }>(
  values: T,
  today: string,
) => {
  const mondays = nextMondays(today);
  const startDate = mondays.find(day => day === values.startDate) ?? mondays[0];
  const sundays = challengeSundays(startDate);

  return {
    ...values,
    startDate,
    endDate: sundays.find(day => day === values.endDate) ?? sundays[2],
    every: values.every === 'day' ? 'week' : values.every,
    restEvery: 0,
  };
};

export function NewChallengeForm({ today }: { today: string }) {
  const navigate = useNavigate();
  const announceBadges = useAnnounceBadges();
  const [hasFailed, setHasFailed] = useState(false);

  const defaults = {
    rhythm: 'daily',
    startDate: today,
    endDate: addDays(today, 29),
    model: 'increasing',
    amount: 1,
    step: 1,
    every: 'day',
    min: 5,
    max: 20,
    restEvery: 0,
    membership: 'solo',
  };

  const [values, setValues] = useState(defaults);
  const isWeekly = values.rhythm === 'weekly';

  const form = useValidatedForm(NewChallengeSchema, async data => {
    setHasFailed(false);

    try {
      const { goalId, badges } = await createChallenge({ data });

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
        const next = { ...defaults, ...Object.fromEntries(new FormData(event.currentTarget)) };

        setValues(next.rhythm === 'weekly' ? weeklyValues(next, today) : next);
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
      <RadioField
        name="rhythm"
        legend="À quel rythme ?"
        options={[
          { value: 'daily', label: 'Par jour' },
          { value: 'weekly', label: 'Par semaine' },
        ]}
      />
      <div className="grid grid-cols-2 items-start gap-3">
        <FormField id="startDate" label="Premier jour" error={form.fieldError('startDate')}>
          {isWeekly ? (
            <DaySelect
              {...form.field('startDate')}
              days={nextMondays(today)}
              defaultValue={values.startDate}
            />
          ) : (
            <Input
              {...form.field('startDate')}
              type="date"
              min={today}
              defaultValue={values.startDate}
            />
          )}
        </FormField>
        <FormField id="endDate" label="Dernier jour" error={form.fieldError('endDate')}>
          {isWeekly ? (
            <DaySelect
              key={values.startDate}
              {...form.field('endDate')}
              days={challengeSundays(values.startDate)}
              defaultValue={values.endDate}
            />
          ) : (
            <Input
              {...form.field('endDate')}
              type="date"
              min={today}
              defaultValue={values.endDate}
            />
          )}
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
            {isWeekly
              ? 'L’effort de chaque semaine est tiré au sort. Tu le découvres le lundi.'
              : 'L’effort de chaque jour est tiré au sort. Tu le découvres le jour même.'}
          </p>
          {!isWeekly && (
            <FormField
              id="restEvery"
              label="Des jours de repos ?"
              error={form.fieldError('restEvery')}
            >
              <NativeSelect {...form.field('restEvery')} defaultValue={defaults.restEvery}>
                {REST_INTERVALS.map(interval => (
                  <option key={interval} value={interval}>
                    {restLabel(interval)}
                  </option>
                ))}
              </NativeSelect>
            </FormField>
          )}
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
            key={values.rhythm}
            name="every"
            defaultValue={values.every}
            legend="Ça augmente quand ?"
            options={[
              ...(isWeekly ? [] : [{ value: 'day', label: 'Chaque jour' }]),
              { value: 'week', label: 'Chaque semaine' },
              { value: 'month', label: 'Chaque mois' },
            ]}
          />
        </Fragment>
      )}
      <MembershipField />
      <VisibilityField isGroup={values.membership === 'group'} />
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

function DaySelect({ days, ...props }: { days: string[] } & ComponentProps<typeof NativeSelect>) {
  return (
    <NativeSelect {...props}>
      {days.map(day => (
        <option key={day} value={day}>
          {new Date(day).toLocaleDateString('fr-BE', {
            day: 'numeric',
            month: 'short',
            year: 'numeric',
            timeZone: 'UTC',
          })}
        </option>
      ))}
    </NativeSelect>
  );
}
