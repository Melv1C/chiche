import { pgTable, primaryKey, text } from 'drizzle-orm/pg-core';

import { timestamps, userId } from './schema';

/** A device that receives the user's reminders, through its push subscription. */
export const pushDevice = pgTable(
  'push_device',
  {
    userId: userId(),
    endpoint: text().notNull(),
    p256dh: text().notNull(),
    auth: text().notNull(),
    ...timestamps,
  },
  table => [primaryKey({ columns: [table.userId, table.endpoint] })],
);
