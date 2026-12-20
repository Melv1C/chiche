import { z } from '@/lib/zod';

export const PushEndpointSchema = z.object({ endpoint: z.url() });

/** A browser's push subscription, as `PushSubscription.toJSON()` gives it. */
export const PushDeviceSchema = PushEndpointSchema.extend({
  keys: z.object({ p256dh: z.string().min(1), auth: z.string().min(1) }),
});

export const DEFAULT_REMINDER_TIME = '20:00';

/** The quarter hours of a day, from 00:00 to 23:45. */
export const REMINDER_TIMES = Array.from({ length: 96 }, (_, quarter) =>
  [Math.floor(quarter / 4), (quarter % 4) * 15].map(n => String(n).padStart(2, '0')).join(':'),
);

export const ReminderTimeSchema = z.object({ time: z.enum(REMINDER_TIMES) });
