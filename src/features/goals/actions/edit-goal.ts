import { createServerFn } from '@tanstack/react-start';
import { eq } from 'drizzle-orm';

import { requireOwnGoal } from '@/features/goals/lib/require-own-goal';
import { brusselsDay } from '@/features/goals/lib/season';
import { db } from '@/lib/db/db';
import { goal, goalTarget } from '@/lib/db/goal-schema';
import { EditGoalSchema, GoalIdSchema } from '@/schemas/goal';

/** Change a goal. Its new target applies from the current period on: earlier ones keep theirs. */
export const editGoal = createServerFn({ method: 'POST' })
  .validator(EditGoalSchema)
  .handler(async ({ data: { goalId, target, ...values } }) => {
    const { startDate } = await requireOwnGoal(goalId);

    const today = brusselsDay(new Date());
    const appliesFrom = startDate > today ? startDate : today;

    await db.transaction(async tx => {
      await tx.update(goal).set(values).where(eq(goal.id, goalId));

      await tx
        .insert(goalTarget)
        .values({ goalId, appliesFrom, target })
        .onConflictDoUpdate({
          target: [goalTarget.goalId, goalTarget.appliesFrom],
          set: { target },
        });
    });
  });

/** Hide a goal for good. Its entries stay in the database. */
export const dropGoal = createServerFn({ method: 'POST' })
  .validator(GoalIdSchema)
  .handler(async ({ data: { goalId } }) => {
    await requireOwnGoal(goalId);

    await db.update(goal).set({ droppedAt: new Date() }).where(eq(goal.id, goalId));
  });
