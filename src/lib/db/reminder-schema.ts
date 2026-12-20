import { date, pgTable, primaryKey, text } from 'drizzle-orm/pg-core';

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

/** The day of the user's last reminder, so that they never get two the same day. */
export const reminder = pgTable('reminder', {
  userId: userId().primaryKey(),
  lastSentOn: date().notNull(),
});

/** The time of the user's reminder, HH:MM in Brussels time. Without a row, 20:00. */
export const reminderTime = pgTable('reminder_time', {
  userId: userId().primaryKey(),
  time: text().notNull(),
});
