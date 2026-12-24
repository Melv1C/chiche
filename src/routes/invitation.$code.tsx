import { Link, createFileRoute, useRouter } from '@tanstack/react-router';
import { useState, useTransition } from 'react';

import { Failure } from '@/components/failure';
import { FullPageMessage } from '@/components/full-page-message';
import { HomeButton } from '@/components/layout/not-found';
import { Button } from '@/components/ui/button';
import { AccountButtons } from '@/features/auth/components/account-buttons';
import { useAnnounceBadges } from '@/features/badges/lib/use-announce-badges';
import { acceptInvitation, fetchInvitation } from '@/features/friends/actions/invitation';
import { isChallenge } from '@/features/goals/lib/goal-season';
import { longDate, targetLabel } from '@/features/goals/lib/target-label';
import { GroupInvitation } from '@/features/groups/components/group-invitation';
import { pageTitle } from '@/lib/site';

const previewOf = (invitation: Awaited<ReturnType<typeof fetchInvitation>>) => {
  if ('name' in invitation) {
    return {
      title: `${invitation.name} te défie`,
      description: 'Rejoins-moi sur Chiche pour tenir nos résolutions. Chiche ?',
    };
  }

  if (invitation.status !== 'group' || invitation.group.status !== 'open') {
    return;
  }

  const { group } = invitation;

  return {
    title: `${group.creator} te défie : ${group.title}`,
    description: `${
      group.endDate !== null && isChallenge(group)
        ? `Du ${longDate(group.startDate)} au ${longDate(group.endDate)}`
        : targetLabel(group)
    }, à plusieurs. Chiche ?`,
  };
};

export const Route = createFileRoute('/invitation/$code')({
  loader: async ({ params }) => fetchInvitation({ data: params }),
  head: ({ loaderData }) => {
    const preview = loaderData && previewOf(loaderData);

    return {
      meta: [
        { title: pageTitle('Invitation') },
        ...(preview
          ? [
              { property: 'og:title', content: preview.title },
              { property: 'og:description', content: preview.description },
            ]
          : []),
      ],
    };
  },
  component: InvitationPage,
});

function InvitationPage() {
  const { code } = Route.useParams();
  const invitation = Route.useLoaderData();

  if (invitation.status === 'unknown') {
    return (
      <FullPageMessage title="Ce lien ne mène à personne" actions={<HomeButton />}>
        Il est incomplet, ou a été remplacé. Demandes-en un nouveau.
      </FullPageMessage>
    );
  }

  if (invitation.status === 'group') {
    return (
      <GroupInvitation code={code} group={invitation.group} isSignedIn={invitation.isSignedIn} />
    );
  }

  if (invitation.status === 'own') {
    return (
      <FullPageMessage title="C’est ton propre lien" actions={<FriendsButton />}>
        Être ami avec soi-même, c’est beau. Mais envoie-le plutôt à quelqu’un.
      </FullPageMessage>
    );
  }

  if (invitation.status === 'friend') {
    return (
      <FullPageMessage title={`${invitation.name} et toi êtes amis`} actions={<FriendsButton />}>
        Plus moyen de te défiler en douce.
      </FullPageMessage>
    );
  }

  if (invitation.status === 'signed-out') {
    return (
      <FullPageMessage
        title={`${invitation.name} te défie`}
        actions={<AccountButtons invitation={code} />}
      >
        Sur Chiche, on tient ses bonnes résolutions entre amis. Il te faut un compte pour accepter.
      </FullPageMessage>
    );
  }

  return (
    <FullPageMessage title={`${invitation.name} te défie`} actions={<AcceptButton code={code} />}>
      Devenez amis et tenez vos bonnes résolutions ensemble. Chiche ?
    </FullPageMessage>
  );
}

function FriendsButton() {
  return (
    <Button asChild>
      <Link to="/amis">Voir mes amis</Link>
    </Button>
  );
}

function AcceptButton({ code }: { code: string }) {
  const router = useRouter();
  const announceBadges = useAnnounceBadges();
  const [isPending, startTransition] = useTransition();
  const [hasFailed, setHasFailed] = useState(false);

  const accept = () => {
    setHasFailed(false);

    startTransition(async () => {
      try {
        announceBadges(await acceptInvitation({ data: { code } }));

        await router.invalidate();
      } catch {
        setHasFailed(true);
      }
    });
  };

  return (
    <div className="grid gap-3">
      <Button disabled={isPending} onClick={accept}>
        Devenir amis
      </Button>
      <Button asChild variant="link-muted">
        <Link to="/">Non merci</Link>
      </Button>
      {hasFailed && <Failure />}
    </div>
  );
}
