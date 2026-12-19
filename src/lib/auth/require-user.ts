import '@tanstack/react-start/server-only';
import { redirect } from '@tanstack/react-router';
import { getRequestHeaders } from '@tanstack/react-start/server';

import { auth } from './server-auth';

/** The signed-in user. Sends a visitor without a session to the sign-in page. */
export const requireUser = async () => {
  const session = await auth.api.getSession({ headers: getRequestHeaders() });

  if (!session) {
    throw redirect({ to: '/connexion' });
  }

  return session.user;
};
