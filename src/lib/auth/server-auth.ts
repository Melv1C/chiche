import '@tanstack/react-start/server-only';
import { betterAuth } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { tanstackStartCookies } from 'better-auth/tanstack-start';

import { db } from '@/lib/db/db';
import { trySendLinkEmail } from '@/lib/email';
import { env } from '@/lib/env/env';
import { MIN_PASSWORD_LENGTH } from '@/schemas/auth';

export const auth = betterAuth({
  database: drizzleAdapter(db, { provider: 'pg' }),
  secret: env.BETTER_AUTH_SECRET,
  baseURL: env.BASE_URL,
  // WARNING: Traefik overwrites x-real-ip; a header it passes through would let a client pick its own IP
  advanced: { ipAddress: { ipAddressHeaders: ['x-real-ip'] } },
  emailAndPassword: {
    enabled: true,
    minPasswordLength: MIN_PASSWORD_LENGTH,
    requireEmailVerification: true,
    revokeSessionsOnPasswordReset: true,
    // WARNING: not awaited: a slower answer for an existing account would tell who has one
    // oxlint-disable-next-line typescript/require-await
    sendResetPassword: async ({ user, url }) => {
      void trySendLinkEmail({
        to: user.email,
        subject: 'Ton nouveau mot de passe Chiche',
        intro: 'Tu as demandé à changer ton mot de passe Chiche.',
        action: 'Choisir un nouveau mot de passe',
        url,
        outro:
          'Le lien est valable une heure. Si tu n’as rien demandé, ignore cet e-mail : ton mot de passe ne change pas.',
      });
    },
  },
  emailVerification: {
    sendOnSignUp: true,
    sendOnSignIn: true,
    autoSignInAfterVerification: true,
    // oxlint-disable-next-line typescript/require-await
    sendVerificationEmail: async ({ user, url }) => {
      void trySendLinkEmail({
        to: user.email,
        subject: 'Confirme ton adresse e-mail',
        intro: 'Confirme ton adresse e-mail pour activer ton compte Chiche.',
        action: 'Confirmer mon adresse',
        url,
        outro:
          'Le lien est valable une heure. Si tu n’as pas créé de compte Chiche, ignore cet e-mail.',
      });
    },
  },
  plugins: [
    // WARNING: must stay last so auth cookies are set through TanStack Start cookie helpers
    tanstackStartCookies(),
  ],
});
