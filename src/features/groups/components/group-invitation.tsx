import { Link, useNavigate, useRouter } from '@tanstack/react-router';
import { useState } from 'react';

import { Failure } from '@/components/failure';
import { FullPageMessage } from '@/components/full-page-message';
import { HomeButton } from '@/components/layout/not-found';
import { Button } from '@/components/ui/button';
import { useValidatedForm } from '@/components/validated-form';
import { AccountButtons } from '@/features/auth/components/account-buttons';
import { useAnnounceBadges } from '@/features/badges/lib/use-announce-badges';
import type { fetchInvitation } from '@/features/friends/actions/invitation';
import { VisibilityField } from '@/features/goals/components/visibility-field';
import { isChallenge } from '@/features/goals/lib/goal-season';
import { longDate, targetLabel } from '@/features/goals/lib/target-label';
import { joinGroup } from '@/features/groups/actions/join-group';
import { JoinGroupSchema } from '@/schemas/group';

type Group = Extract<Awaited<ReturnType<typeof fetchInvitation>>, { status: 'group' }>['group'];

const effortLabel = (group: Extract<Group, { status: 'open' }>) => {
  const { target, unit, rhythm, startDate, hasStarted } = group;

  if (!isChallenge(group)) {
    return hasStarted ? 'C’est déjà commencé.' : `Commence le ${longDate(startDate)}.`;
  }

  const isWeekly = rhythm === 'weekly';

  if (!hasStarted) {
    return `Un effort par ${isWeekly ? 'semaine' : 'jour'}, compté en ${unit}.`;
  }

  return `${isWeekly ? 'Cette semaine' : 'Aujourd’hui'} : ${target === 0 ? 'repos' : `${target} ${unit}`}.`;
};

/** What a group's link shows: the goal to join, or why the visitor cannot. */
export function GroupInvitation({
  code,
  group,
  isSignedIn,
}: {
  code: string;
  group: Group;
  isSignedIn: boolean;
}) {
  if (group.status === 'member') {
    return (
      <FullPageMessage
        title="Tu es déjà dans ce groupe"
        actions={
          <Button asChild>
            <Link to="/objectifs/$goalId" params={{ goalId: group.goalId }}>
              Voir l’objectif
            </Link>
          </Button>
        }
      >
        Une promesse suffit. Envoie plutôt le lien à quelqu’un d’autre.
      </FullPageMessage>
    );
  }

  if (group.status === 'over') {
    return (
      <FullPageMessage title="Cet objectif est terminé" actions={<HomeButton />}>
        Plus personne ne le suit. Lances-en un autre.
      </FullPageMessage>
    );
  }

  if (group.status === 'full') {
    return (
      <FullPageMessage title="Ce groupe est complet" actions={<HomeButton />}>
        20 membres, c’est le maximum. Lance ton propre objectif.
      </FullPageMessage>
    );
  }

  return (
    <FullPageMessage
      title={`${group.creator} te défie`}
      actions={isSignedIn ? <JoinForm code={code} /> : <AccountButtons invitation={code} />}
    >
      <span className="block font-semibold wrap-break-word text-foreground">
        {group.endDate !== null && isChallenge(group)
          ? `${group.title}, du ${longDate(group.startDate)} au ${longDate(group.endDate)}`
          : `${group.title} : ${targetLabel(group)}`}
      </span>
      {group.endDate !== null && <span className="block">{effortLabel(group)}</span>}
      Les membres du groupe voient ton prénom et ta progression sur cet objectif, rien d’autre.
    </FullPageMessage>
  );
}

function JoinForm({ code }: { code: string }) {
  const router = useRouter();
  const navigate = useNavigate();
  const announceBadges = useAnnounceBadges();
  const [hasFailed, setHasFailed] = useState(false);

  const form = useValidatedForm(JoinGroupSchema, async data => {
    setHasFailed(false);

    try {
      const joined = await joinGroup({ data });

      if (joined) {
        announceBadges(joined.badges);

        await navigate({ to: '/objectifs/$goalId', params: { goalId: joined.goalId } });
      } else {
        await router.invalidate();
      }
    } catch {
      setHasFailed(true);
    }

    return {};
  });

  return (
    <form noValidate onSubmit={form.onSubmit} className="grid flex-1 gap-5">
      <input type="hidden" name="code" value={code} />
      <VisibilityField isGroup />
      <Button type="submit" size="lg" disabled={form.isPending}>
        Rejoindre
      </Button>
      <Button asChild variant="link-muted">
        <Link to="/">Non merci</Link>
      </Button>
      {hasFailed && <Failure />}
    </form>
  );
}
