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
import { isChallenge as isChallengeGoal } from '@/features/goals/lib/goal-season';
import { longDate, progressLabel, targetLabel } from '@/features/goals/lib/target-label';
import { stopGroup } from '@/features/groups/actions/manage-group';
import { EditGoalSchema } from '@/schemas/goal';
import { EditLimitSchema } from '@/schemas/limit';

import { VisibilityField } from './visibility-field';

type Goal = Awaited<ReturnType<typeof fetchGoal>>;

type EditableGoal = Pick<
  Goal,
  'title' | 'unit' | 'rhythm' | 'direction' | 'target' | 'visibility'
> & {
  endDate?: string | null;
  hasFixedTarget?: boolean;
  group: { isCreator: boolean } | null;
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
  const isChallenge = isChallengeGoal(goal);
  const isOver = goal.endDate !== null && goal.endDate < goal.today;
  const label = goal.direction === 'less' ? progressLabel(goal, goal.amount) : targetLabel(goal);
  const dropLabel = isChallenge ? 'Abandonner le défi' : 'Abandonner l’objectif';

  const close = () => {
    setIsOpen(false);
  };

  return (
    <section className="grid gap-5 border-t pt-6">
      <div>
        <h2 className="text-xl font-bold">{isChallenge ? 'Ton défi' : 'Ton objectif'}</h2>
        <p className="wrap-break-word text-muted-foreground first-letter:uppercase">
          {goal.endDate !== null && isChallenge
            ? `Du ${longDate(goal.startDate)} au ${longDate(goal.endDate)}`
            : label}
        </p>
        <p className="text-muted-foreground">{visibilityLabel(goal)}</p>
      </div>
      {isOpen ? (
        <>
          <EditForm goalId={goalId} goal={goal} onClose={close} />
          <DropGoal
            goalId={goalId}
            isGroup={goal.group !== null}
            trigger={goal.group ? 'Quitter le groupe' : dropLabel}
          />
          {goal.group?.isCreator === true && !isOver && (
            <StopGroup goalId={goalId} isChallenge={isChallenge} />
          )}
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

/** The form that changes a goal's title, target and visibility. The targets of a challenge never change, nor that of a total that is over. In a group, only the creator changes the title and the target. */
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
  const isMember = goal.group?.isCreator === false;
  const isChallenge = isChallengeGoal(goal);
  const shared = goal.hasFixedTarget === true ? 'la promesse' : 'la promesse et l’objectif';

  const schema = goal.direction === 'less' ? EditLimitSchema : EditGoalSchema;

  const form = useValidatedForm(schema, async data => {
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
      {!isMember && (
        <FormField id="title" label="Ta promesse" error={form.fieldError('title')}>
          <Input
            {...form.field('title')}
            defaultValue={goal.title}
            autoComplete="off"
            ref={focus}
          />
        </FormField>
      )}
      {goal.hasFixedTarget !== true && !isMember && (
        <FormField id="target" label={`Objectif (${goal.unit})`} error={form.fieldError('target')}>
          <Input
            {...form.field('target')}
            type="number"
            inputMode="numeric"
            defaultValue={goal.target}
          />
        </FormField>
      )}
      <VisibilityField defaultValue={goal.visibility} isGroup={goal.group !== null} />
      <p className="text-sm text-muted-foreground">
        {isMember && `Seul le créateur du groupe change ${shared}. `}
        {goal.group?.isCreator === true && `Tu changes ${shared} pour tout le groupe. `}
        {isChallenge && 'Les jours et les quantités d’un défi ne changent pas.'}
        {!isMember && !isChallenge && (
          <>
            L’unité et {goal.endDate ? 'les dates' : 'le rythme'} ne changent pas. Pour ça,{' '}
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
export function DropGoal({
  goalId,
  isGroup,
  trigger,
}: {
  goalId: string;
  isGroup: boolean;
  trigger: ReactNode;
}) {
  const navigate = useNavigate();
  const announceBadges = useAnnounceBadges();

  return (
    <ConfirmAction
      trigger={trigger}
      question={
        isGroup
          ? 'Déjà ? Le groupe continue sans toi, et tu ne pourras plus rien y noter.'
          : 'Déjà ? Ça quitte ta liste pour de bon, et tu ne pourras plus rien y noter.'
      }
      cancel="Non, je continue"
      confirm="Oui, j’abandonne"
      action={async () => {
        announceBadges(await dropGoal({ data: { goalId } }));

        await navigate({ to: '/' });
      }}
    />
  );
}

function StopGroup({ goalId, isChallenge }: { goalId: string; isChallenge: boolean }) {
  const navigate = useNavigate();
  const announceBadges = useAnnounceBadges();

  return (
    <ConfirmAction
      trigger="Arrêter pour tout le monde"
      question={`On arrête tout ? ${isChallenge ? 'Le défi' : 'L’objectif'} quitte la liste de chaque membre pour de bon.`}
      cancel="Non, on continue"
      confirm="Oui, on arrête"
      action={async () => {
        announceBadges(await stopGroup({ data: { goalId } }));

        await navigate({ to: '/' });
      }}
    />
  );
}
