/// <reference types="vite/client" />
import { HeadContent, Outlet, Scripts, createRootRoute } from '@tanstack/react-router';
import { type PropsWithChildren, useEffect } from 'react';

import { BadgeAnnouncer } from '@/features/badges/components/badge-announcer';
import { SITE_DESCRIPTION, SITE_NAME } from '@/lib/site';

import appCss from '@/styles.css?url';

export const Route = createRootRoute({
  head: () => ({
    meta: [
      // oxlint-disable-next-line unicorn/text-encoding-identifier-case -- HTML requires "utf-8"
      { charSet: 'utf-8' },
      { name: 'viewport', content: 'width=device-width, initial-scale=1, viewport-fit=cover' },
      { name: 'theme-color', content: '#ffffff' },
      { name: 'apple-mobile-web-app-title', content: SITE_NAME },
      { title: SITE_NAME },
      { name: 'description', content: SITE_DESCRIPTION },
    ],
    links: [
      { rel: 'stylesheet', href: appCss },
      { rel: 'icon', href: '/chiche.svg', type: 'image/svg+xml' },
      { rel: 'apple-touch-icon', href: '/apple-touch-icon.png' },
      { rel: 'manifest', href: '/manifest.webmanifest' },
    ],
  }),
  shellComponent: RootDocument,
  component: () => (
    <BadgeAnnouncer>
      <Outlet />
    </BadgeAnnouncer>
  ),
});

function RootDocument({ children }: PropsWithChildren) {
  useEffect(() => {
    document.documentElement.dataset.hydrated = '';
  }, []);

  return (
    <html suppressHydrationWarning lang="fr">
      <head>
        <HeadContent />
      </head>
      <body className="antialiased">
        {children}
        <Scripts />
      </body>
    </html>
  );
}
