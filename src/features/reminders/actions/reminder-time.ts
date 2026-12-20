import { createServerFn } from '@tanstack/react-start';
import { eq } from 'drizzle-orm';

import { pushPublicKey } from '@/features/reminders/lib/send-push';
import { requireUser } from '@/lib/auth/require-user';
import { db } from '@/lib/db/db';
import { reminderTime } from '@/lib/db/reminder-schema';
import { DEFAULT_REMINDER_TIME, ReminderTimeSchema } from '@/schemas/reminder';

/** The signed-in user's reminder time, and the key a browser subscribes with. */
export const fetchReminderSettings = createServerFn({ method: 'GET' }).handler(async () => {
  const { id: userId } = await requireUser();

  const [saved] = await db.select().from(reminderTime).where(eq(reminderTime.userId, userId));

  return { time: saved?.time ?? DEFAULT_REMINDER_TIME, pushKey: pushPublicKey };
});

/** Set the time of the signed-in user's reminder, for every device. */
export const saveReminderTime = createServerFn({ method: 'POST' })
  .validator(ReminderTimeSchema)
  .handler(async ({ data: { time } }) => {
    const { id: userId } = await requireUser();

    await db
      .insert(reminderTime)
      .values({ userId, time })
      .onConflictDoUpdate({ target: reminderTime.userId, set: { time } });
  });
