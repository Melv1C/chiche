import { createServerFn } from '@tanstack/react-start';
import { getRequestHeaders } from '@tanstack/react-start/server';

import { auth } from './server-auth';

/** The signed-in user's public details, or null. */
export const fetchCurrentUser = createServerFn({ method: 'GET' }).handler(async () => {
  const session = await auth.api.getSession({ headers: getRequestHeaders() });

  return session ? { name: session.user.name } : null;
});
