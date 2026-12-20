import { z } from '@/lib/zod';

export const FeedSchema = z.object({ before: z.int().optional() });
