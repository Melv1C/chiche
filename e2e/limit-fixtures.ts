import { goal, goalTarget } from '@/lib/db/goal-schema';

import type { Database } from './fixtures';

/** A public « Au plus » goal named « Alcool ». */
export const insertLimit = async (
  db: Database,
  values: { userId: string; rhythm: 'daily' | 'weekly' | 'yearly'; startDate: string },
  target: number,
) => {
  const [{ goalId }] = await db
    .insert(goal)
    .values({
      ...values,
      title: 'Alcool',
      unit: 'verres',
      direction: 'less',
      visibility: 'public',
    })
    .returning({ goalId: goal.id });

  await db.insert(goalTarget).values({ goalId, appliesFrom: values.startDate, target });

  return goalId;
};
