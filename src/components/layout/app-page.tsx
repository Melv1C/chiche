import { Link, useLocation } from '@tanstack/react-router';
import { Award, ListChecks, Plus, Settings2, UsersRound, type LucideIcon } from 'lucide-react';
import type { PropsWithChildren, ReactNode } from 'react';

/** A page of the app, with the navigation at the bottom of the screen. `floating` stays just above it. */
export function AppPage({ children, floating }: PropsWithChildren<{ floating?: ReactNode }>) {
  const isNewChallenge = useLocation({ select: ({ pathname }) => pathname === '/defis/nouveau' });

  return (
    <div className="flex min-h-dvh flex-col">
      {children}
      <div className="sticky bottom-0 z-10">
        <div className="pointer-events-none absolute inset-x-0 bottom-full flex justify-center pb-3">
          {floating}
        </div>
        <nav aria-label="Navigation principale" className="border-t bg-background pb-safe">
          <ul className="mx-auto flex max-w-md px-1 py-2">
            <NavItem to="/" Icon={ListChecks}>
              Objectifs
            </NavItem>
            <NavItem to="/amis" Icon={UsersRound}>
              Amis
            </NavItem>
            <NavItem to="/objectifs/nouveau" Icon={Plus} isCurrent={isNewChallenge}>
              Ajouter
            </NavItem>
            <NavItem to="/badges" Icon={Award}>
              Badges
            </NavItem>
            <NavItem to="/reglages" Icon={Settings2}>
              Réglages
            </NavItem>
          </ul>
        </nav>
      </div>
    </div>
  );
}

function NavItem({
  to,
  Icon,
  isCurrent = false,
  children,
}: PropsWithChildren<{
  to: '/' | '/amis' | '/objectifs/nouveau' | '/badges' | '/reglages';
  Icon: LucideIcon;
  isCurrent?: boolean;
}>) {
  return (
    <li className="min-w-0 flex-1">
      <Link
        to={to}
        activeOptions={{ exact: true }}
        aria-current={isCurrent ? 'page' : undefined}
        className="group grid justify-items-center gap-0.5 text-xs font-semibold text-muted-foreground aria-[current=page]:text-foreground"
      >
        <span className="rounded-full px-4 py-1 group-aria-[current=page]:bg-pea">
          <Icon aria-hidden className="size-6" />
        </span>
        {children}
      </Link>
    </li>
  );
}
