import { pgTable, primaryKey, text, timestamp, uuid } from 'drizzle-orm/pg-core';

import { goal } from './goal-schema';
import { userId } from './schema';

export const badge = pgTable(
  'badge',
  {
    userId: userId(),
    badge: text().notNull(),
    /** Null for a badge that no goal earned, such as the one for a first friend */
    goalId: uuid().references(() => goal.id, { onDelete: 'cascade' }),
    unlockedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  table => [primaryKey({ columns: [table.userId, table.badge] })],
);
