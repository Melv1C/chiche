import { addMonths } from '@/features/goals/lib/challenge';
import { challengeSundays } from '@/features/goals/lib/challenge-weeks';
import { mondayOf } from '@/features/goals/lib/periods';
import { REST_INTERVALS } from '@/features/goals/lib/random-targets';
import { addDays } from '@/features/goals/lib/season';
import { z } from '@/lib/zod';

import { NewGoalSchema } from './goal';
import { DatesSchema } from './new-goal';

const PlanDatesSchema = DatesSchema.extend({ rhythm: z.enum(['daily', 'weekly']) });

const AmountSchema = NewGoalSchema.shape.target.max(100_000, 'Entre 100 000 au plus');

const hasDates = ({ value }: { value: unknown }) => PlanDatesSchema.safeParse(value).success;

const PeriodSchema = PlanDatesSchema.refine(
  ({ rhythm, startDate, endDate }) => rhythm === 'weekly' || endDate >= addDays(startDate, 6),
  { path: ['endDate'], error: 'Un défi dure au moins 7 jours', when: hasDates },
)
  .refine(
    ({ rhythm, startDate, endDate }) =>
      rhythm === 'daily' ||
      (startDate === mondayOf(startDate) && challengeSundays(startDate).includes(endDate)),
    {
      path: ['endDate'],
      error: 'Choisis un lundi, puis un dimanche 2 semaines plus tard ou après',
      when: hasDates,
    },
  )
  .refine(({ startDate, endDate }) => endDate < addMonths(startDate, 12), {
    path: ['endDate'],
    error: 'Un défi dure un an au plus',
    when: hasDates,
  });

const IncreasingSchema = PeriodSchema.safeExtend({
  model: z.literal('increasing'),
  amount: AmountSchema,
  step: NewGoalSchema.shape.target.max(1000, 'Entre 1 000 au plus'),
  every: z.enum(['day', 'week', 'month']),
}).refine(({ rhythm, every }) => rhythm === 'daily' || every !== 'day', { path: ['every'] });

const RangeSchema = z.object({ min: AmountSchema, max: AmountSchema });

const RandomSchema = PeriodSchema.safeExtend({
  model: z.literal('random'),
  ...RangeSchema.shape,
  restEvery: z.coerce.number().pipe(z.literal(REST_INTERVALS)).default(0),
})
  .refine(({ rhythm, restEvery }) => rhythm === 'daily' || restEvery === 0, { path: ['restEvery'] })
  .refine(({ min, max }) => max >= min, {
    path: ['max'],
    error: 'Entre au moins le minimum',
    when: ({ value }) => RangeSchema.safeParse(value).success,
  });

export const ChallengePlanSchema = z.discriminatedUnion('model', [IncreasingSchema, RandomSchema]);

const { title, unit, visibility, membership } = NewGoalSchema.shape;

export const NewChallengeSchema = z.discriminatedUnion('model', [
  IncreasingSchema.safeExtend({ title, unit, visibility, membership }),
  RandomSchema.safeExtend({ title, unit, visibility, membership }),
]);
