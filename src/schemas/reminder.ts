import { z } from '@/lib/zod';

export const PushEndpointSchema = z.object({ endpoint: z.url() });

/** A browser's push subscription, as `PushSubscription.toJSON()` gives it. */
export const PushDeviceSchema = PushEndpointSchema.extend({
  keys: z.object({ p256dh: z.string().min(1), auth: z.string().min(1) }),
});
