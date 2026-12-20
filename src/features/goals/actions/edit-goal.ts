import { createServerFn } from '@tanstack/react-start';
import { eq } from 'drizzle-orm';

import { unlockBadges } from '@/features/badges/lib/unlock-badges';
import { changeGoal } from '@/features/feed/lib/change-goal';
import { waitsForChoice } from '@/features/goals/lib/goal-season';
import { targetOn } from '@/features/goals/lib/progress';
import { requireOwnGoal } from '@/features/goals/lib/require-own-goal';
import { brusselsDay, yearOf } from '@/features/goals/lib/season';
import { db } from '@/lib/db/db';
import { goal, goalTarget } from '@/lib/db/goal-schema';
import { EditGoalSchema, GoalIdSchema } from '@/schemas/goal';

const newYearOf = (today: string) => `${yearOf(today)}-01-01`;

/** Continue a goal of last year in this one, as it is. Returns the badges this unlocks. */
export const keepGoal = createServerFn({ method: 'POST' })
  .validator(GoalIdSchema)
  .handler(async ({ data: { goalId } }) => {
    const found = await requireOwnGoal(goalId);

    const today = brusselsDay(new Date());

    if (!waitsForChoice(found, today)) {
      throw new Error('This goal does not wait for a choice');
    }

    await changeGoal(goalId, today, async tx => {
      await tx
        .insert(goalTarget)
        .values({
          goalId,
          appliesFrom: newYearOf(today),
          target: targetOn(found.targets, today),
        })
        .onConflictDoNothing();
    });

    return unlockBadges(found.userId);
  });

/**
 * Change a goal. Its new target applies from the current period on: earlier ones keep theirs.
 * A goal of last year is kept, with its new target from 1 January. A challenge keeps its targets, and a group goal its title too. Returns the badges this unlocks.
 */
export const editGoal = createServerFn({ method: 'POST' })
  .validator(EditGoalSchema)
  .handler(async ({ data: { goalId, title, target, visibility } }) => {
    const found = await requireOwnGoal(goalId);

    if (found.groupId === null && (target === undefined) !== (found.endDate !== null)) {
      throw new Error('Only a goal without an end date changes its target');
    }

    if (found.groupId !== null && (title !== undefined || target !== undefined)) {
      throw new Error('A member cannot change the title or the target of a group goal');
    }

    const today = brusselsDay(new Date());
    const firstDay = waitsForChoice(found, today) ? newYearOf(today) : today;
    const appliesFrom = found.startDate > firstDay ? found.startDate : firstDay;

    await changeGoal(goalId, today, async tx => {
      await tx.update(goal).set({ title, visibility }).where(eq(goal.id, goalId));

      if (target !== undefined) {
        await tx
          .insert(goalTarget)
          .values({ goalId, appliesFrom, target })
          .onConflictDoUpdate({
            target: [goalTarget.goalId, goalTarget.appliesFrom],
            set: { target },
          });
      }
    });

    return unlockBadges(found.userId);
  });

/** Hide a goal for good. Its entries stay in the database. Returns the badges this unlocks. */
export const dropGoal = createServerFn({ method: 'POST' })
  .validator(GoalIdSchema)
  .handler(async ({ data: { goalId } }) => {
    const { userId } = await requireOwnGoal(goalId);

    await db.update(goal).set({ droppedAt: new Date() }).where(eq(goal.id, goalId));

    return unlockBadges(userId);
  });
