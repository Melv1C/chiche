import { createServerFn } from '@tanstack/react-start';
import { and, eq } from 'drizzle-orm';

import { pushPublicKey, sendPush } from '@/features/reminders/lib/send-push';
import { requireUser } from '@/lib/auth/require-user';
import { db } from '@/lib/db/db';
import { pushDevice } from '@/lib/db/reminder-schema';
import { PushDeviceSchema, PushEndpointSchema } from '@/schemas/reminder';

/** The key a browser subscribes with, null when the server cannot send notifications. */
export const fetchPushKey = createServerFn({ method: 'GET' }).handler(() => pushPublicKey);

/** Save this device for the signed-in user, replacing its old entry, then send it a first notification. */
export const saveDevice = createServerFn({ method: 'POST' })
  .validator(PushDeviceSchema)
  .handler(async ({ data: { endpoint, keys } }) => {
    const { id: userId } = await requireUser();

    const device = { endpoint, ...keys };

    await db
      .insert(pushDevice)
      .values({ userId, ...device })
      .onConflictDoUpdate({ target: [pushDevice.userId, pushDevice.endpoint], set: keys });

    await sendPush(device, 'C’est noté', 'Le soir, je te rappellerai ce qu’il te reste à faire.');
  });

/** Stop the signed-in user's reminders on this device. */
export const removeDevice = createServerFn({ method: 'POST' })
  .validator(PushEndpointSchema)
  .handler(async ({ data: { endpoint } }) => {
    const { id: userId } = await requireUser();

    await db
      .delete(pushDevice)
      .where(and(eq(pushDevice.userId, userId), eq(pushDevice.endpoint, endpoint)));
  });
