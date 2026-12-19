import { describe, expect, it } from 'vite-plus/test';

import { missingSetup } from './preflight';

const ready = { dependencies: true, envFile: true, databaseUrl: false };

describe(missingSetup, () => {
  it('finds nothing missing in a set-up worktree', () => {
    expect(missingSetup('dev', ready)).toStrictEqual([]);
    expect(missingSetup('check', ready)).toStrictEqual([]);
  });

  it('reports a worktree whose setup never ran', () => {
    const fresh = { dependencies: false, envFile: false, databaseUrl: false };

    expect(missingSetup('check', fresh)).toStrictEqual(['node_modules', '.env']);

    expect(missingSetup('dev', fresh)).toStrictEqual(['node_modules', '.env']);
  });

  it('lets check run without .env when DATABASE_URL is set, as in CI', () => {
    const ci = { dependencies: true, envFile: false, databaseUrl: true };

    expect(missingSetup('check', ci)).toStrictEqual([]);
  });

  it('needs .env for dev, whose port and sign-in origin come from BASE_URL', () => {
    const noEnv = { ...ready, envFile: false, databaseUrl: true };

    expect(missingSetup('dev', noEnv)).toStrictEqual(['.env']);
  });
});
