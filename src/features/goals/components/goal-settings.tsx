import { Link, useNavigate, useRouter } from '@tanstack/react-router';
import { useState, useTransition } from 'react';

import { FormField } from '@/components/form-field';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useValidatedForm } from '@/components/validated-form';
import { UNEXPECTED_ERROR } from '@/features/auth/lib/messages';
import { useAnnounceBadges } from '@/features/badges/lib/use-announce-badges';
import type { fetchGoal } from '@/features/goals/actions/days';
import { dropGoal, editGoal } from '@/features/goals/actions/edit-goal';
import { targetLabel } from '@/features/goals/lib/target-label';
import { EditGoalSchema } from '@/schemas/goal';

import { VisibilityField } from './visibility-field';

type Goal = Awaited<ReturnType<typeof fetchGoal>>;

/** The goal's target and visibility. « Changer l’objectif » opens the form that edits or drops it. */
export function GoalSettings({ goalId, goal }: { goalId: string; goal: Goal }) {
  const [isOpen, setIsOpen] = useState(false);

  const close = () => {
    setIsOpen(false);
  };

  return (
    <section className="grid gap-5 border-t pt-6">
      <div>
        <h2 className="text-xl font-bold">Ton objectif</h2>
        <p className="wrap-break-word text-muted-foreground">{targetLabel(goal)}</p>
        <p className="text-muted-foreground">
          {goal.visibility === 'public' ? 'Visible par tes amis' : 'Visible par toi uniquement'}
        </p>
      </div>
      {isOpen ? (
        <>
          <EditForm goalId={goalId} goal={goal} onClose={close} />
          <DropGoal goalId={goalId} />
        </>
      ) : (
        <Button
          variant="outline"
          onClick={() => {
            setIsOpen(true);
          }}
        >
          Changer l’objectif
        </Button>
      )}
    </section>
  );
}

const focus = (element: HTMLElement | null) => {
  element?.focus();
};

function EditForm({ goalId, goal, onClose }: { goalId: string; goal: Goal; onClose: () => void }) {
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
      <FormField id="title" label="Ta promesse" error={form.fieldError('title')}>
        <Input {...form.field('title')} defaultValue={goal.title} autoComplete="off" ref={focus} />
      </FormField>
      <FormField id="target" label={`Objectif (${goal.unit})`} error={form.fieldError('target')}>
        <Input
          {...form.field('target')}
          type="number"
          inputMode="numeric"
          defaultValue={goal.target}
        />
      </FormField>
      <VisibilityField defaultValue={goal.visibility} />
      <p className="text-sm text-muted-foreground">
        L’unité et le rythme ne changent pas. Pour ça,{' '}
        <Link to="/objectifs/nouveau" className="font-semibold underline">
          crée un nouvel objectif
        </Link>
        .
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

function DropGoal({ goalId }: { goalId: string }) {
  const navigate = useNavigate();
  const announceBadges = useAnnounceBadges();
  const [isPending, startTransition] = useTransition();
  const [isConfirming, setIsConfirming] = useState(false);
  const [hasFailed, setHasFailed] = useState(false);

  const drop = () => {
    setHasFailed(false);

    startTransition(async () => {
      try {
        announceBadges(await dropGoal({ data: { goalId } }));

        await navigate({ to: '/' });
      } catch {
        setHasFailed(true);
      }
    });
  };

  if (!isConfirming) {
    return (
      <Button
        variant="link-muted"
        onClick={() => {
          setIsConfirming(true);
        }}
      >
        Abandonner l’objectif
      </Button>
    );
  }

  return (
    <fieldset className="grid gap-3">
      <legend className="mb-3">
        Déjà ? L’objectif quitte ta liste pour de bon, et tu ne pourras plus rien y noter.
      </legend>
      {hasFailed && <Failure />}
      <div className="flex flex-wrap justify-end gap-2">
        <Button
          variant="outline"
          ref={focus}
          onClick={() => {
            setIsConfirming(false);
          }}
        >
          Non, je continue
        </Button>
        <Button variant="destructive" disabled={isPending} onClick={drop}>
          Oui, j’abandonne
        </Button>
      </div>
    </fieldset>
  );
}

function Failure() {
  return (
    <p role="alert" className="text-sm text-destructive">
      {UNEXPECTED_ERROR}
    </p>
  );
}
