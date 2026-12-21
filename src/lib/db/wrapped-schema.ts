import { date, pgTable } from 'drizzle-orm/pg-core';

import { userId } from './schema';

/** The last month whose wrapped card the user closed, as its first day. */
export const closedWrapped = pgTable('closed_wrapped', {
  userId: userId().primaryKey(),
  month: date().notNull(),
});
