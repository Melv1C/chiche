import { useRouter } from '@tanstack/react-router';
import { useState } from 'react';

import { FormField } from '@/components/form-field';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useValidatedForm } from '@/components/validated-form';
import { UNEXPECTED_ERROR } from '@/features/auth/lib/messages';
import { useAnnounceBadges } from '@/features/badges/lib/use-announce-badges';
import { setDay, type fetchGoal } from '@/features/goals/actions/days';
import { isRest } from '@/features/goals/lib/target';
import { SetDaySchema } from '@/schemas/goal';

type Goal = Awaited<ReturnType<typeof fetchGoal>>;

const dayLabel = (day: string, today: string) => {
  if (day === today) {
    return 'Aujourd’hui';
  }

  const label = new Date(day).toLocaleDateString('fr-BE', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    timeZone: 'UTC',
  });

  return `${label[0].toUpperCase()}${label.slice(1)}`;
};

/** The goal's days with their amounts. « Modifier » turns one of them into a form. */
export function DayList({ goalId, goal }: { goalId: string; goal: Goal }) {
  const [editedDay, setEditedDay] = useState<string>();

  return (
    <ul aria-label="Derniers jours" className="divide-y">
      {goal.days.map(({ day, amount, target }) => {
        const label = dayLabel(day, goal.today);

        return (
          <li key={day} className="py-4">
            {day === editedDay ? (
              <DayForm
                goalId={goalId}
                day={day}
                amount={amount}
                label={`${label} (${goal.unit})`}
                onClose={() => {
                  setEditedDay(current => (current === day ? undefined : current));
                }}
              />
            ) : (
              <div className="flex items-center gap-4">
                <div className="min-w-0 flex-1">
                  <h2 className="font-bold">{label}</h2>
                  <p className="wrap-break-word text-muted-foreground">
                    {isRest({ direction: goal.direction, target }) ? (
                      'Repos'
                    ) : (
                      <>
                        {amount}{' '}
                        {goal.endDate !== null && goal.rhythm === 'daily' && `sur ${target} `}
                        {goal.unit}
                      </>
                    )}
                  </p>
                </div>
                {!isRest({ direction: goal.direction, target }) && (
                  <Button
                    variant="outline"
                    aria-label={`Modifier : ${label}`}
                    onClick={() => {
                      setEditedDay(day);
                    }}
                  >
                    Modifier
                  </Button>
                )}
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}

const focusAndSelect = (input: HTMLInputElement | null) => {
  input?.focus();

  input?.select();
};

function DayForm({
  goalId,
  day,
  amount,
  label,
  onClose,
}: {
  goalId: string;
  day: string;
  amount: number;
  label: string;
  onClose: () => void;
}) {
  const router = useRouter();
  const announceBadges = useAnnounceBadges();
  const [hasFailed, setHasFailed] = useState(false);

  const form = useValidatedForm(SetDaySchema, async data => {
    setHasFailed(false);

    try {
      announceBadges(await setDay({ data }));

      await router.invalidate();

      onClose();
    } catch {
      setHasFailed(true);
    }

    return {};
  });

  return (
    <form noValidate onSubmit={form.onSubmit} className="grid gap-3">
      <input type="hidden" name="goalId" value={goalId} />
      <input type="hidden" name="day" value={day} />
      <FormField id="amount" label={label} error={form.fieldError('amount')}>
        <Input
          {...form.field('amount')}
          type="number"
          inputMode="numeric"
          defaultValue={amount}
          ref={focusAndSelect}
        />
      </FormField>
      {hasFailed && (
        <p role="alert" className="text-sm text-destructive">
          {UNEXPECTED_ERROR}
        </p>
      )}
      <div className="flex justify-end gap-2">
        <Button type="button" variant="ghost" onClick={onClose}>
          Fermer
        </Button>
        <Button type="submit" disabled={form.isPending}>
          Enregistrer
        </Button>
      </div>
    </form>
  );
}
