import { Link, createFileRoute, useRouter } from '@tanstack/react-router';
import { useState, useTransition } from 'react';

import { Failure } from '@/components/failure';
import { FullPageMessage } from '@/components/full-page-message';
import { HomeButton } from '@/components/layout/not-found';
import { Button } from '@/components/ui/button';
import { acceptInvitation, fetchInvitation } from '@/features/friends/actions/invitation';
import { pageTitle } from '@/lib/site';

export const Route = createFileRoute('/invitation/$code')({
  preloadStaleTime: 0,
  loader: async ({ params }) => fetchInvitation({ data: params }),
  head: () => ({ meta: [{ title: pageTitle('Invitation') }] }),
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
        actions={
          <>
            <Button asChild>
              <Link to="/inscription" search={{ invitation: code }}>
                Créer un compte
              </Link>
            </Button>
            <Button asChild variant="outline">
              <Link to="/connexion" search={{ invitation: code }}>
                J’ai déjà un compte
              </Link>
            </Button>
          </>
        }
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
  const [isPending, startTransition] = useTransition();
  const [hasFailed, setHasFailed] = useState(false);

  const accept = () => {
    setHasFailed(false);

    startTransition(async () => {
      try {
        await acceptInvitation({ data: { code } });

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
