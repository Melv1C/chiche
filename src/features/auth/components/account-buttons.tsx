import { Link } from '@tanstack/react-router';

import { Button } from '@/components/ui/button';

/** Sign up or sign in, then come back to the invitation. */
export function AccountButtons({ invitation }: { invitation: string }) {
  return (
    <>
      <Button asChild>
        <Link to="/inscription" search={{ invitation }}>
          Créer un compte
        </Link>
      </Button>
      <Button asChild variant="outline">
        <Link to="/connexion" search={{ invitation }}>
          J’ai déjà un compte
        </Link>
      </Button>
    </>
  );
}
