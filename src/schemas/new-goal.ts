import { addMonths } from '@/features/goals/lib/challenge';
import { addDays, brusselsDay } from '@/features/goals/lib/season';
import { z } from '@/lib/zod';

import { NewGoalSchema } from './goal';

export const DatesSchema = z.object({
  startDate: z.iso
    .date('Choisis un jour')
    .refine(day => day >= brusselsDay(new Date()), 'Choisis un jour à partir d’aujourd’hui'),
  endDate: z.iso.date('Choisis un jour'),
});

const hasDates = ({ value }: { value: unknown }) => DatesSchema.safeParse(value).success;

/** A new goal. Only a shared total has dates: without them, it lasts until 31 December. */
export const CreateGoalSchema = NewGoalSchema.extend(DatesSchema.partial().shape)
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
