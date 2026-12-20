import { createRouter } from '@tanstack/react-router';

import { NotFound } from '@/components/layout/not-found';
import { PageLoading } from '@/components/layout/page-loading';
import { RouteError } from '@/components/layout/route-error';
import { listenForInstallDialog } from '@/features/install/lib/use-install-prompt';
import { registerServiceWorker } from '@/features/reminders/lib/push-subscription';

import { routeTree } from './routeTree.gen';

if (typeof window !== 'undefined') {
  listenForInstallDialog();

  registerServiceWorker();
}

export function getRouter() {
  return createRouter({
    routeTree,
    scrollRestoration: true,
    defaultPreload: 'intent',
    defaultStaleReloadMode: 'blocking',
    defaultPendingComponent: PageLoading,
    defaultNotFoundComponent: NotFound,
    defaultErrorComponent: RouteError,
  });
}

declare module '@tanstack/react-router' {
  interface Register {
    router: ReturnType<typeof getRouter>;
  }
}
