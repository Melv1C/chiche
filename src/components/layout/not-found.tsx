import { Link } from '@tanstack/react-router';

import { FullPageMessage } from '@/components/full-page-message';
import { Button } from '@/components/ui/button';

export function NotFound() {
  return (
    <FullPageMessage title="Page introuvable" actions={<HomeButton />}>
      Même le pois chiche a cherché. Vérifie l’adresse.
    </FullPageMessage>
  );
}

/** The way out of a message page: back to the home page. */
export function HomeButton() {
  return (
    <Button asChild variant="outline">
      <Link to="/">Retour à l’accueil</Link>
    </Button>
  );
}
