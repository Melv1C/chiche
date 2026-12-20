import { pgTable, primaryKey, text, timestamp, uuid } from 'drizzle-orm/pg-core';

import { goal } from './goal-schema';
import { userId } from './schema';

export const badge = pgTable(
  'badge',
  {
    userId: userId(),
    badge: text().notNull(),
    goalId: uuid()
      .notNull()
      .references(() => goal.id, { onDelete: 'cascade' }),
    unlockedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  table => [primaryKey({ columns: [table.userId, table.badge] })],
);
