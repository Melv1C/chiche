import { describe, expect, it } from 'vite-plus/test';

import { parseEnv } from './schema';

const DATABASE = { DATABASE_URL: 'postgresql://chiche:chiche@localhost:5433/chiche' };

describe(parseEnv, () => {
  it('fills development defaults', () => {
    const env = parseEnv(DATABASE);

    expect(env.BASE_URL).toBe('http://localhost:3000');
    expect(env.BETTER_AUTH_SECRET.length).toBeGreaterThan(0);
  });

  it('refuses a production server without an auth secret', () => {
    expect(() => parseEnv({ ...DATABASE, NODE_ENV: 'production' })).toThrow(/BETTER_AUTH_SECRET/u);
  });
});
