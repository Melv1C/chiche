import { index, pgTable, primaryKey, text } from 'drizzle-orm/pg-core';

import { user, userId } from './schema';

export const invitation = pgTable('invitation', {
  userId: userId().primaryKey(),
  code: text().notNull().unique(),
});

/** A friendship is two rows, one for each side. */
export const friendship = pgTable(
  'friendship',
  {
    userId: userId(),
    friendId: text()
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
  },
  table => [primaryKey({ columns: [table.userId, table.friendId] }), index().on(table.friendId)],
);
