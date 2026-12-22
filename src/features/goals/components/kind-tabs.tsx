import { Link } from '@tanstack/react-router';

const KINDS = [
  { to: '/objectifs/nouveau', label: 'Un objectif' },
  { to: '/defis/nouveau', label: 'Un défi' },
] as const;

/** The choice between a new goal and a new challenge, at the top of both forms. */
export function KindTabs() {
  return (
    <nav aria-label="Que veux-tu ajouter ?" className="flex gap-1 rounded-full bg-secondary p-1">
      {KINDS.map(({ to, label }) => (
        <Link
          key={to}
          to={to}
          replace
          className="flex h-11 flex-1 items-center justify-center rounded-full font-semibold aria-[current=page]:bg-primary aria-[current=page]:text-primary-foreground"
        >
          {label}
        </Link>
      ))}
    </nav>
  );
}
