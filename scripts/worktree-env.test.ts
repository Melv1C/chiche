import { describe, expect, it } from 'vite-plus/test';

import {
  databaseName,
  e2eDatabaseName,
  isE2eDatabaseName,
  worktreeDatabaseName,
} from './database-names';
import { buildWorktreeEnv } from './worktree-env';

const EXAMPLE = `# Public base URL
BASE_URL="http://localhost:3000"

# Email
RESEND_API_KEY="example-key"
`;

describe(buildWorktreeEnv, () => {
  it("takes the main checkout's values over the example and keeps the variables only it has", () => {
    const main = 'RESEND_API_KEY="main-key"\nONLY_IN_MAIN="from-main"\n';

    expect(buildWorktreeEnv(EXAMPLE, main, {})).toBe(`# Public base URL
BASE_URL="http://localhost:3000"

# Email
RESEND_API_KEY="main-key"

# From the main checkout's .env
ONLY_IN_MAIN="from-main"
`);
  });

  it("gives the worktree its own base URL over the main checkout's", () => {
    const main = 'BASE_URL="http://localhost:3999"\n';

    expect(buildWorktreeEnv(EXAMPLE, main, { BASE_URL: 'http://localhost:3142' }))
      .toBe(`# Public base URL
BASE_URL="http://localhost:3142"

# Email
RESEND_API_KEY="example-key"
`);
  });

  it('starts from the example alone when the main checkout has no .env', () => {
    expect(buildWorktreeEnv(EXAMPLE, null, { BASE_URL: 'http://localhost:3142' }))
      .toBe(`# Public base URL
BASE_URL="http://localhost:3142"

# Email
RESEND_API_KEY="example-key"
`);
  });
});

describe('database names', () => {
  it("keeps a worktree's database and its end-to-end one within Postgres' 63 characters", () => {
    const slug = 'a'.repeat(70);

    expect(worktreeDatabaseName(slug)).toBe(`chiche_${'a'.repeat(56)}`);
    expect(e2eDatabaseName(worktreeDatabaseName(slug))).toBe(`chiche_${'a'.repeat(52)}_e2e`);
    expect(e2eDatabaseName('chiche_feat_x')).toBe('chiche_feat_x_e2e');
  });

  it('treats only an end-to-end database as throwaway', () => {
    expect(isE2eDatabaseName('chiche_feat_x_e2e')).toBe(true);
    expect(isE2eDatabaseName('chiche_feat_x')).toBe(false);
    expect(isE2eDatabaseName('_e2e')).toBe(false);
  });

  it('reads the database from a URL and refuses a name unsafe to quote into SQL', () => {
    expect(databaseName('postgresql://u:p@localhost:5433/chiche_x')).toBe('chiche_x');
    expect(() => databaseName('postgresql://u:p@localhost:5433/Artnote')).toThrow(/lowercase/u);
    expect(() => databaseName('postgresql://u:p@localhost:5433/a%22b')).toThrow(/lowercase/u);
  });
});
