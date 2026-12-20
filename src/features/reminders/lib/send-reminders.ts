import '@tanstack/react-start/server-only';
import { and, eq, isNull, ne, or } from 'drizzle-orm';
import { WebPushError } from 'web-push';

import { goalsWithProgress } from '@/features/goals/lib/goals-with-progress';
import { brusselsDay } from '@/features/goals/lib/season';
import { lineFor } from '@/features/mascot/lib/lines';
import { db } from '@/lib/db/db';
import { pushDevice, reminder, reminderTime } from '@/lib/db/reminder-schema';
import { DEFAULT_REMINDER_TIME } from '@/schemas/reminder';

import { goalsLeft } from './goals-left';
import { pushPublicKey, sendPush } from './send-push';

const GONE = new Set([404, 410]);

const claimToday = async (userId: string, today: string) => {
  const claimed = await db
    .insert(reminder)
    .values({ userId, lastSentOn: today })
    .onConflictDoUpdate({
      target: reminder.userId,
      set: { lastSentOn: today },
      setWhere: ne(reminder.lastSentOn, today),
    })
    .returning();

  return claimed.length > 0;
};

const remind = async (userId: string, count: number, today: string) => {
  const devices = await db.select().from(pushDevice).where(eq(pushDevice.userId, userId));

  const title = `Il te reste ${count} objectif${count > 1 ? 's' : ''}`;
  const body = lineFor('mocking', Number(today.slice(8)));

  await Promise.all(
    devices.map(async device =>
      sendPush(device, title, body).catch(async (error: unknown) => {
        if (error instanceof WebPushError && GONE.has(error.statusCode)) {
          await db
            .delete(pushDevice)
            .where(and(eq(pushDevice.userId, userId), eq(pushDevice.endpoint, device.endpoint)));
        } else {
          console.error(error);
        }
      }),
    ),
  );
};

/** Remind each user with a device of the goals left today, once a day at most. Does nothing without the keys. */
export const sendReminders = async (now = new Date()) => {
  if (!pushPublicKey) {
    return;
  }

  const today = brusselsDay(now);

  const users = await db
    .selectDistinct({
      userId: pushDevice.userId,
      lastSentOn: reminder.lastSentOn,
      time: reminderTime.time,
    })
    .from(pushDevice)
    .leftJoin(reminder, eq(reminder.userId, pushDevice.userId))
    .leftJoin(reminderTime, eq(reminderTime.userId, pushDevice.userId))
    .where(or(isNull(reminder.lastSentOn), ne(reminder.lastSentOn, today)));

  await Promise.all(
    users.map(async ({ userId, lastSentOn, time }) => {
      const count = goalsLeft({
        goals: await goalsWithProgress(userId, today),
        time: time ?? DEFAULT_REMINDER_TIME,
        lastSentOn,
        now,
      });

      if (count > 0 && (await claimToday(userId, today))) {
        await remind(userId, count, today);
      }
    }),
  );
};
