import { addMonths } from '@/features/goals/lib/challenge';
import { addDays, brusselsDay } from '@/features/goals/lib/season';
import { z } from '@/lib/zod';

import { NewGoalSchema } from './goal';

const DatesSchema = z.object({
  startDate: z.iso
    .date('Choisis un jour')
    .refine(day => day >= brusselsDay(new Date()), 'Choisis un jour à partir d’aujourd’hui'),
  endDate: z.iso.date('Choisis un jour'),
});

const hasDates = ({ value }: { value: unknown }) => DatesSchema.safeParse(value).success;

export const ChallengePlanSchema = DatesSchema.extend({
  amount: NewGoalSchema.shape.target.max(100_000, 'Entre 100 000 au plus'),
  step: NewGoalSchema.shape.target.max(1000, 'Entre 1 000 au plus'),
  every: z.enum(['day', 'week', 'month']),
})
  .refine(({ startDate, endDate }) => endDate >= addDays(startDate, 6), {
    path: ['endDate'],
    error: 'Un défi dure au moins 7 jours',
    when: hasDates,
  })
  .refine(({ startDate, endDate }) => endDate < addMonths(startDate, 12), {
    path: ['endDate'],
    error: 'Un défi dure un an au plus',
    when: hasDates,
  });

export const NewChallengeSchema = ChallengePlanSchema.safeExtend(
  NewGoalSchema.pick({ title: true, unit: true, visibility: true }).shape,
);
