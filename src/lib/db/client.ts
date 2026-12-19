import { drizzle } from 'drizzle-orm/node-postgres';

import { account, session, user, verification } from './schema';

export const createDatabase = (url: string) =>
  drizzle(url, { casing: 'snake_case', schema: { account, session, user, verification } });
