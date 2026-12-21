import '@tanstack/react-start/server-only';
import { and, eq, isNull, ne, or } from 'drizzle-orm';
import { WebPushError } from 'web-push';

import { goalsWithProgress } from '@/features/goals/lib/goals-with-progress';
import { brusselsDay } from '@/features/goals/lib/season';
import { lineFor } from '@/features/mascot/lib/lines';
import { wrappedName } from '@/features/wrapped/lib/labels';
import { findWrappedCard } from '@/features/wrapped/lib/wrapped-card';
import { db } from '@/lib/db/db';
import { pushDevice, reminder, reminderTime } from '@/lib/db/reminder-schema';
import { DEFAULT_REMINDER_TIME } from '@/schemas/reminder';

import { goalsLeft, isDue } from './goals-left';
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

const notificationFor = async (userId: string, today: string) => {
  const [, month, day] = today.split('-').map(Number);

  const wrapped = day === 1 ? await findWrappedCard(userId, today) : null;

  if (wrapped) {
    return {
      title: `Ton ${wrappedName(wrapped.month)} est prêt`,
      body: lineFor('mocking', month),
    };
  }

  const count = goalsLeft(await goalsWithProgress(userId, today), today);

  return count > 0
    ? {
        title: `Il te reste ${count} objectif${count > 1 ? 's' : ''}`,
        body: lineFor('mocking', day),
      }
    : null;
};

const notify = async (userId: string, { title, body }: { title: string; body: string }) => {
  const devices = await db.select().from(pushDevice).where(eq(pushDevice.userId, userId));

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

/**
 * Remind each user with a device of the goals left today, or on the 1st announce their wrapped
 * instead. Once a day at most. Does nothing without the keys.
 */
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
      if (!isDue({ time: time ?? DEFAULT_REMINDER_TIME, lastSentOn, now })) {
        return;
      }

      const notification = await notificationFor(userId, today);

      if (notification && (await claimToday(userId, today))) {
        await notify(userId, notification);
      }
    }),
  );
};
