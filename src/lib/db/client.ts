import { drizzle } from 'drizzle-orm/node-postgres';

import {
  entry,
  entryRelations,
  goal,
  goalRelations,
  goalTarget,
  goalTargetRelations,
} from './goal-schema';
import { goalGroup } from './group-schema';
import { account, session, user, verification } from './schema';

export const createDatabase = (url: string) =>
  drizzle(url, {
    casing: 'snake_case',
    schema: {
      account,
      session,
      user,
      verification,
      entry,
      entryRelations,
      goal,
      goalGroup,
      goalRelations,
      goalTarget,
      goalTargetRelations,
    },
  });
