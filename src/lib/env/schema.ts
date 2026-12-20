import { z } from '@/lib/zod';

import { DEFAULT_BASE_URL } from './base-url';

const envSchema = z
  .object({
    NODE_ENV: z.string().optional(),
    BASE_URL: z.url().default(DEFAULT_BASE_URL),
    DATABASE_URL: z.url(),
    BETTER_AUTH_SECRET: z.string().min(32).optional(),
    RESEND_API_KEY: z.string().optional(),
    VAPID_PUBLIC_KEY: z.string().optional(),
    VAPID_PRIVATE_KEY: z.string().optional(),
  })
  .refine(env => env.NODE_ENV !== 'production' || env.BETTER_AUTH_SECRET, {
    path: ['BETTER_AUTH_SECRET'],
    error: 'required when NODE_ENV=production',
  })
  .transform(env => ({
    ...env,
    BETTER_AUTH_SECRET: env.BETTER_AUTH_SECRET ?? 'dev-only-better-auth-secret-0123456789',
  }));

/** Parse environment variables, throwing one error that lists every invalid variable. */
export function parseEnv(source: Record<string, string | undefined>) {
  const result = envSchema.safeParse(source);

  if (!result.success) {
    const issues = result.error.issues.map(issue => `${issue.path.join('.')}: ${issue.message}`);

    throw new Error(`Invalid environment variables:\n${issues.join('\n')}`);
  }

  return result.data;
}
