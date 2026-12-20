import { Link } from '@tanstack/react-router';
import type { PropsWithChildren } from 'react';

/** A main page of the app, with the navigation at the bottom of the screen. */
export function AppPage({ children }: PropsWithChildren) {
  return (
    <div className="flex min-h-dvh flex-col">
      {children}
      <nav
        aria-label="Navigation principale"
        className="sticky bottom-0 border-t bg-background pb-safe"
      >
        <ul className="mx-auto flex max-w-md">
          <NavItem to="/">Objectifs</NavItem>
          <NavItem to="/amis">Amis</NavItem>
          <NavItem to="/badges">Badges</NavItem>
        </ul>
      </nav>
    </div>
  );
}

function NavItem({ to, children }: PropsWithChildren<{ to: '/' | '/amis' | '/badges' }>) {
  return (
    <li className="flex-1">
      <Link
        to={to}
        activeOptions={{ exact: true }}
        className="block py-4 text-center font-semibold text-muted-foreground aria-[current=page]:text-foreground aria-[current=page]:underline aria-[current=page]:decoration-2 aria-[current=page]:underline-offset-4"
      >
        {children}
      </Link>
    </li>
  );
}
