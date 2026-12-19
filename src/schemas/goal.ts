import { z } from '@/lib/zod';

const TARGET_MESSAGE = 'Entre un nombre entier à partir de 1';

export const NewGoalSchema = z.object({
  title: z.string().trim().min(1, 'Entre ta promesse').max(80),
  unit: z.string().trim().min(1, 'Entre une unité').max(30),
  target: z.coerce.number(TARGET_MESSAGE).int(TARGET_MESSAGE).min(1, TARGET_MESSAGE).max(1_000_000),
  rhythm: z.enum(['daily', 'weekly', 'yearly']),
  visibility: z.enum(['private', 'public']),
  year: z.coerce.number().int().optional(),
});

export const AddOneSchema = z.object({ goalId: z.uuid() });

export const UndoOneSchema = z.object({ goalId: z.uuid(), day: z.iso.date() });
