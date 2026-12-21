import { z } from '@/lib/zod';

/** The month of a wrapped, as its first day. */
export const WrappedMonthSchema = z.object({ month: z.iso.date() });
