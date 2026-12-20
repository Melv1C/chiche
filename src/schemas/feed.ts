import { z } from '@/lib/zod';

export const FeedSchema = z.object({ before: z.int().optional() });

export const EMOJIS = ['👏', '😂', '🔥'] as const;

export const ReactionSchema = z.object({
  eventId: z.int(),
  emoji: z.enum(EMOJIS),
  isOn: z.boolean(),
});
