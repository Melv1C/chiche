import { pgTable, text, uuid } from 'drizzle-orm/pg-core';

/** Each member of a group has their own goal. The creator is the one who joined first among those still in it. */
export const goalGroup = pgTable('goal_group', {
  id: uuid().primaryKey().defaultRandom(),
  /** What the link to join carries */
  code: text().notNull().unique(),
});
