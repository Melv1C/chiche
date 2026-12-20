import { Link, useNavigate, useRouter } from '@tanstack/react-router';
import { useState, type ReactNode } from 'react';

import { ConfirmAction } from '@/components/confirm-action';
import { Failure } from '@/components/failure';
import { FormField } from '@/components/form-field';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useValidatedForm } from '@/components/validated-form';
import { useAnnounceBadges } from '@/features/badges/lib/use-announce-badges';
import type { fetchGoal } from '@/features/goals/actions/days';
import { dropGoal, editGoal } from '@/features/goals/actions/edit-goal';
import { longDate, targetLabel } from '@/features/goals/lib/target-label';
import { EditGoalSchema } from '@/schemas/goal';

import { VisibilityField } from './visibility-field';

type Goal = Awaited<ReturnType<typeof fetchGoal>>;

type EditableGoal = Pick<Goal, 'title' | 'unit' | 'target' | 'visibility'> & {
  endDate?: string | null;
  isGroup: boolean;
};

const visibilityLabel = ({ visibility, group }: Goal) => {
  if (group) {
    return visibility === 'public'
      ? 'Visible par ton groupe et tes amis'
      : 'Visible par ton groupe uniquement';
  }

  return visibility === 'public' ? 'Visible par tes amis' : 'Visible par toi uniquement';
};

/** The goal's target and visibility. « Changer » opens the form that edits or drops it. */
export function GoalSettings({ goalId, goal }: { goalId: string; goal: Goal }) {
  const [isOpen, setIsOpen] = useState(false);
  const isChallenge = goal.endDate !== null;

  const close = () => {
    setIsOpen(false);
  };

  return (
    <section className="grid gap-5 border-t pt-6">
      <div>
        <h2 className="text-xl font-bold">{isChallenge ? 'Ton défi' : 'Ton objectif'}</h2>
        <p className="wrap-break-word text-muted-foreground">
          {goal.endDate === null
            ? targetLabel(goal)
            : `Du ${longDate(goal.startDate)} au ${longDate(goal.endDate)}`}
        </p>
        <p className="text-muted-foreground">{visibilityLabel(goal)}</p>
      </div>
      {isOpen ? (
        <>
          <EditForm
            goalId={goalId}
            goal={{ ...goal, isGroup: goal.group !== null }}
            onClose={close}
          />
          <DropGoal
            goalId={goalId}
            trigger={isChallenge ? 'Abandonner le défi' : 'Abandonner l’objectif'}
          />
        </>
      ) : (
        <Button
          variant="outline"
          onClick={() => {
            setIsOpen(true);
          }}
        >
          {isChallenge ? 'Changer le défi' : 'Changer l’objectif'}
        </Button>
      )}
    </section>
  );
}

const focus = (element: HTMLElement | null) => {
  element?.focus();
};

/** The form that changes a goal's title, target and visibility. The targets of a challenge never change, nor the title and target of a group goal. */
export function EditForm({
  goalId,
  goal,
  onClose,
}: {
  goalId: string;
  goal: EditableGoal;
  onClose: () => void;
}) {
  const router = useRouter();
  const announceBadges = useAnnounceBadges();
  const [hasFailed, setHasFailed] = useState(false);

  const form = useValidatedForm(EditGoalSchema, async data => {
    setHasFailed(false);

    try {
      announceBadges(await editGoal({ data }));

      await router.invalidate();

      onClose();
    } catch {
      setHasFailed(true);
    }

    return {};
  });

  return (
    <form noValidate onSubmit={form.onSubmit} className="grid gap-5">
      <input type="hidden" name="goalId" value={goalId} />
      {!goal.isGroup && (
        <FormField id="title" label="Ta promesse" error={form.fieldError('title')}>
          <Input
            {...form.field('title')}
            defaultValue={goal.title}
            autoComplete="off"
            ref={focus}
          />
        </FormField>
      )}
      {!goal.endDate && !goal.isGroup && (
        <FormField id="target" label={`Objectif (${goal.unit})`} error={form.fieldError('target')}>
          <Input
            {...form.field('target')}
            type="number"
            inputMode="numeric"
            defaultValue={goal.target}
          />
        </FormField>
      )}
      <VisibilityField defaultValue={goal.visibility} isGroup={goal.isGroup} />
      <p className="text-sm text-muted-foreground">
        {goal.isGroup && 'La promesse et l’objectif sont les mêmes pour tout le groupe.'}
        {goal.endDate && 'Les jours et les quantités d’un défi ne changent pas.'}
        {!goal.isGroup && !goal.endDate && (
          <>
            L’unité et le rythme ne changent pas. Pour ça,{' '}
            <Link to="/objectifs/nouveau" className="font-semibold underline">
              crée un nouvel objectif
            </Link>
            .
          </>
        )}
      </p>
      {hasFailed && <Failure />}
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

/** Drop a goal after a confirmation, then go to the home page. */
export function DropGoal({ goalId, trigger }: { goalId: string; trigger: ReactNode }) {
  const navigate = useNavigate();
  const announceBadges = useAnnounceBadges();

  return (
    <ConfirmAction
      trigger={trigger}
      question="Déjà ? Ça quitte ta liste pour de bon, et tu ne pourras plus rien y noter."
      cancel="Non, je continue"
      confirm="Oui, j’abandonne"
      action={async () => {
        announceBadges(await dropGoal({ data: { goalId } }));

        await navigate({ to: '/' });
      }}
    />
  );
}
