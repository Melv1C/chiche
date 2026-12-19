import { DEFAULT_BASE_URL, portOf } from '@/lib/env/base-url';

import { assertLocalDatabase } from './assert-local-db';
import { databaseName, e2eDatabaseName, withDatabase } from './database-names';

export const E2E_AUTH_SECRET = 'e2e-better-auth-secret-0123456789';

/**
 * Where the end-to-end run serves the app and keeps its data: a database beside this worktree's,
 * recreated on every run, and a port in 10000–10999, so it never collides with a dev server.
 */
export function e2eEnv(env: { BASE_URL?: string; DATABASE_URL?: string }) {
  const url = assertLocalDatabase(env.DATABASE_URL);
  const base = new URL(env.BASE_URL ?? DEFAULT_BASE_URL);

  base.port = String(10_000 + (portOf(base.href) % 1000));

  return {
    BASE_URL: base.origin,
    DATABASE_URL: withDatabase(url, e2eDatabaseName(databaseName(url))),
  };
}
