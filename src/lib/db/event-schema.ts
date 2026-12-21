import { sql } from 'drizzle-orm';
import {
  boolean,
  date,
  integer,
  pgTable,
  primaryKey,
  text,
  timestamp,
  unique,
  uuid,
} from 'drizzle-orm/pg-core';

import { goal } from './goal-schema';
import { userId } from './schema';

/** What happened to a goal while it was public or in a group. What a friend or a member may see of it is checked when the feed is read. */
export const event = pgTable(
  'event',
  {
    id: integer().primaryKey().generatedAlwaysAsIdentity(),
    goalId: uuid()
      .notNull()
      .references(() => goal.id, { onDelete: 'cascade' }),
    /** The other goals that earned a badge together with `goalId` */
    otherGoalIds: uuid()
      .array()
      .notNull()
      .default(sql`'{}'`),
    /** Whether the goals were public at that moment. If not, only the group may see it. */
    isPublic: boolean().notNull().default(true),
    kind: text({
      enum: ['created', 'reached', 'slipped', 'retargeted', 'badge', 'finished'],
    }).notNull(),
    /** The first day of the period whose target was reached or whose limit was passed, or the day after a finished challenge or total */
    period: date(),
    /** For a finished challenge, the number of its days or weeks, rest days left out. For a finished total, its target. */
    target: integer(),
    /** The days or weeks done of a finished challenge, or the amount of a finished total */
    done: integer(),
    previousTarget: integer(),
    badge: text(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  table => [unique().on(table.goalId, table.period)],
);

export const reaction = pgTable(
  'reaction',
  {
    eventId: integer()
      .notNull()
      .references(() => event.id, { onDelete: 'cascade' }),
    userId: userId(),
    emoji: text({ enum: ['👏', '😂', '🔥'] }).notNull(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  table => [primaryKey({ columns: [table.eventId, table.userId, table.emoji] })],
);
