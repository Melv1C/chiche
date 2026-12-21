import { relations } from 'drizzle-orm';
import {
  date,
  index,
  integer,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uuid,
} from 'drizzle-orm/pg-core';

import { goalGroup } from './group-schema';
import { timestamps, user, userId } from './schema';

export const goal = pgTable(
  'goal',
  {
    id: uuid().primaryKey().defaultRandom(),
    userId: userId(),
    groupId: uuid().references(() => goalGroup.id),
    title: text().notNull(),
    unit: text().notNull(),
    rhythm: text({ enum: ['daily', 'weekly', 'monthly', 'yearly'] }).notNull(),
    visibility: text({ enum: ['private', 'public'] }).notNull(),
    direction: text({ enum: ['more', 'less'] })
      .notNull()
      .default('more'),
    startDate: date().notNull(),
    /** The last day of a challenge, or of a shared total between two dates, whose rhythm is yearly. Other goals have none. */
    endDate: date(),
    /** When the user closed the summary of a finished challenge or total */
    summaryClosedAt: timestamp({ withTimezone: true }),
    droppedAt: timestamp({ withTimezone: true }),
    /** Who stopped this group goal for everyone, until its owner closes the message that says so */
    stoppedBy: text().references(() => user.id, { onDelete: 'set null' }),
    ...timestamps,
  },
  table => [index().on(table.userId), index().on(table.groupId)],
);

const goalId = () =>
  uuid()
    .notNull()
    .references(() => goal.id, { onDelete: 'cascade' });

export const goalTarget = pgTable(
  'goal_target',
  { goalId: goalId(), appliesFrom: date().notNull(), target: integer().notNull() },
  table => [primaryKey({ columns: [table.goalId, table.appliesFrom] })],
);

export const entry = pgTable(
  'entry',
  { goalId: goalId(), day: date().notNull(), amount: integer().notNull() },
  table => [primaryKey({ columns: [table.goalId, table.day] })],
);

export const goalRelations = relations(goal, ({ one, many }) => ({
  user: one(user, { fields: [goal.userId], references: [user.id] }),
  group: one(goalGroup, { fields: [goal.groupId], references: [goalGroup.id] }),
  targets: many(goalTarget),
  entries: many(entry),
}));

export const goalTargetRelations = relations(goalTarget, ({ one }) => ({
  goal: one(goal, { fields: [goalTarget.goalId], references: [goal.id] }),
}));

export const entryRelations = relations(entry, ({ one }) => ({
  goal: one(goal, { fields: [entry.goalId], references: [goal.id] }),
}));
