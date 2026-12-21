import { addMonths } from '@/features/goals/lib/challenge';
import { addDays, brusselsDay } from '@/features/goals/lib/season';
import { z } from '@/lib/zod';

import { NewGoalSchema } from './goal';
import { LimitSchema } from './limit';

export const DatesSchema = z.object({
  startDate: z.iso
    .date('Choisis un jour')
    .refine(day => day >= brusselsDay(new Date()), 'Choisis un jour à partir d’aujourd’hui'),
  endDate: z.iso.date('Choisis un jour'),
});

const hasDates = ({ value }: { value: unknown }) => DatesSchema.safeParse(value).success;

const GoalSchema = NewGoalSchema.extend(DatesSchema.partial().shape);

const AtLeastSchema = GoalSchema.extend({ direction: z.literal('more') })
  .refine(({ startDate = '', endDate = '' }) => endDate >= addDays(startDate, 6), {
    path: ['endDate'],
    error: 'Un total dure au moins 7 jours',
    when: hasDates,
  })
  .refine(({ startDate = '', endDate = '' }) => endDate < addMonths(startDate, 12), {
    path: ['endDate'],
    error: 'Un total dure un an au plus',
    when: hasDates,
  });

const AtMostSchema = GoalSchema.extend({
  direction: z.literal('less'),
  target: LimitSchema,
  membership: z.literal('solo').default('solo'),
});

/** A new goal, « Au moins » or « Au plus ». Only a shared total has dates: without them, it lasts until 31 December. An « Au plus » goal is for one person. */
export const CreateGoalSchema = z.discriminatedUnion('direction', [AtLeastSchema, AtMostSchema]);
