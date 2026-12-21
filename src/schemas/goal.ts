import { z } from '@/lib/zod';

const TARGET_MESSAGE = 'Entre un nombre entier à partir de 1';

export const NewGoalSchema = z.object({
  title: z.string().trim().min(1, 'Entre ta promesse').max(80),
  unit: z.string().trim().min(1, 'Entre une unité').max(30),
  target: z.coerce.number(TARGET_MESSAGE).int(TARGET_MESSAGE).min(1, TARGET_MESSAGE).max(1_000_000),
  rhythm: z.enum(['daily', 'weekly', 'monthly', 'yearly']),
  visibility: z.enum(['private', 'public']),
  year: z.coerce.number().int().optional(),
  membership: z.enum(['solo', 'group']).default('solo'),
  /** Whether each member has their own progress, or all add to one total: only for a yearly goal in a group */
  progress: z.enum(['own', 'shared']).default('own'),
});

/** A challenge leaves `target` out: only its title and its visibility change. For a group goal, only the creator gives them. */
export const EditGoalSchema = NewGoalSchema.pick({ title: true, target: true })
  .partial()
  .extend({ goalId: z.uuid(), visibility: NewGoalSchema.shape.visibility });

export const GoalIdSchema = z.object({ goalId: z.uuid() });

/** What to add to today: 1, or all that is missing to reach the target. */
export const AddSchema = z.object({ goalId: z.uuid(), added: z.enum(['one', 'missing']) });

export const UndoAddSchema = z.object({
  goalId: z.uuid(),
  day: z.iso.date(),
  amount: z.int().min(0),
});

const AMOUNT_MESSAGE = 'Entre un nombre entier à partir de 0';

export const SetDaySchema = z.object({
  goalId: z.uuid(),
  day: z.iso.date(),
  amount: z.preprocess(
    value => (value === '' ? undefined : value),
    z.coerce.number(AMOUNT_MESSAGE).int(AMOUNT_MESSAGE).min(0, AMOUNT_MESSAGE).max(1_000_000),
  ),
});
