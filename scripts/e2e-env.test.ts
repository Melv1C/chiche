import { describe, expect, it } from 'vite-plus/test';

import { e2eEnv } from './e2e-env';

describe(e2eEnv, () => {
  it("gives the end-to-end run its own database and port beside the worktree's", () => {
    expect(
      e2eEnv({
        BASE_URL: 'http://localhost:3790',
        DATABASE_URL: 'postgresql://chiche:chiche@localhost:5433/chiche_feat_x',
      }),
    ).toStrictEqual({
      BASE_URL: 'http://localhost:10790',
      DATABASE_URL: 'postgresql://chiche:chiche@localhost:5433/chiche_feat_x_e2e',
    });
  });

  it('falls back to port 3000 when BASE_URL names no port', () => {
    expect(
      e2eEnv({
        BASE_URL: 'http://localhost',
        DATABASE_URL: 'postgresql://ci:ci@localhost:5433/ci',
      }).BASE_URL,
    ).toBe('http://localhost:10000');
  });

  it('refuses a database that is not local', () => {
    expect(() =>
      e2eEnv({
        BASE_URL: 'http://localhost:3100',
        DATABASE_URL: 'postgresql://u:p@db.example.com:5432/chiche',
      }),
    ).toThrow(/localhost/u);
  });
});
