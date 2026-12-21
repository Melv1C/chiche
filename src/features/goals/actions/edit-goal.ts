import { createServerFn } from '@tanstack/react-start';
import { eq } from 'drizzle-orm';

import { unlockBadges } from '@/features/badges/lib/unlock-badges';
import { changeGoal } from '@/features/feed/lib/change-goal';
import { canChangeTarget, waitsForChoice } from '@/features/goals/lib/goal-season';
import { requireOwnGoal } from '@/features/goals/lib/require-own-goal';
import { brusselsDay, yearOf } from '@/features/goals/lib/season';
import { changeGroup, lockGroup } from '@/features/groups/lib/change-group';
import { targetToKeep } from '@/features/groups/lib/new-year';
import { db } from '@/lib/db/db';
import { goal, goalTarget } from '@/lib/db/goal-schema';
import type { z } from '@/lib/zod';
import { EditGoalSchema, GoalIdSchema } from '@/schemas/goal';
import { EditLimitSchema } from '@/schemas/limit';

const newYearOf = (today: string) => `${yearOf(today)}-01-01`;

/** Continue a goal of last year in this one, as it is, or with the target its group has now. Returns the badges this unlocks. */
export const keepGoal = createServerFn({ method: 'POST' })
  .validator(GoalIdSchema)
  .handler(async ({ data: { goalId } }) => {
    const found = await requireOwnGoal(goalId);

    const today = brusselsDay(new Date());

    if (!waitsForChoice(found, today)) {
      throw new Error('This goal does not wait for a choice');
    }

    await db.transaction(async database => {
      if (found.groupId !== null) {
        await lockGroup(found.groupId, database);
      }

      const target = await targetToKeep(found, today, database);

      await changeGoal(goalId, { day: today, database, isOwn: false }, async tx => {
        await tx
          .insert(goalTarget)
          .values({ goalId, appliesFrom: newYearOf(today), target })
          .onConflictDoNothing();
      });
    });

    return unlockBadges(found.userId);
  });

const applyEdit = async (
  found: Awaited<ReturnType<typeof requireOwnGoal>>,
  { title, target, visibility }: Partial<Omit<z.infer<typeof EditGoalSchema>, 'goalId'>>,
  options: Parameters<typeof changeGoal>[1],
) => {
  const { day: today } = options;
  const firstDay = waitsForChoice(found, today) ? newYearOf(today) : today;
  const appliesFrom = found.startDate > firstDay ? found.startDate : firstDay;

  await changeGoal(found.id, options, async tx => {
    await tx.update(goal).set({ title, visibility }).where(eq(goal.id, found.id));

    if (target !== undefined) {
      await tx
        .insert(goalTarget)
        .values({ goalId: found.id, appliesFrom, target })
        .onConflictDoUpdate({
          target: [goalTarget.goalId, goalTarget.appliesFrom],
          set: { target },
        });
    }
  });
};

/**
 * Change a goal. Its new target applies from the current period on: earlier ones keep theirs.
 * A goal of last year is kept, with its new target from 1 January. A challenge keeps its targets, and so does a total between two dates once it is over.
 * The creator of a group changes the title and the target of every member. One who has yet to choose for this year gets the target once they keep the goal. Returns the badges this unlocks.
 */
export const editGoal = createServerFn({ method: 'POST' })
  .validator(EditLimitSchema)
  .handler(async ({ data: { goalId, ...edit } }) => {
    const found = await requireOwnGoal(goalId);

    const today = brusselsDay(new Date());

    if (found.direction === 'more') {
      EditGoalSchema.parse({ goalId, ...edit });
    }

    const hasWrongTarget = canChangeTarget(found, today)
      ? found.groupId === null && edit.target === undefined
      : edit.target !== undefined;

    if (hasWrongTarget) {
      throw new Error('The target of this goal cannot change');
    }

    if (found.groupId !== null && (edit.title !== undefined || edit.target !== undefined)) {
      return changeGroup(goalId, async (database, { members }) => {
        for (const member of members) {
          const isOwn = member.id === goalId;
          const getsTarget = isOwn || !waitsForChoice(member, today);

          // WARNING: one at a time, since the changes share a connection and its savepoints
          // oxlint-disable-next-line eslint/no-await-in-loop
          await applyEdit(
            member,
            {
              title: edit.title,
              target: getsTarget ? edit.target : undefined,
              visibility: isOwn ? edit.visibility : undefined,
            },
            { day: today, database, isOwn },
          );
        }
      });
    }

    await applyEdit(found, edit, { day: today });

    return unlockBadges(found.userId);
  });

/** Hide a goal for good. Its entries stay in the database. Returns the badges this unlocks, and first those the other members of a shared total have earned for the user since their last action. */
export const dropGoal = createServerFn({ method: 'POST' })
  .validator(GoalIdSchema)
  .handler(async ({ data: { goalId } }) => {
    const { userId } = await requireOwnGoal(goalId);

    const badges = await unlockBadges(userId);

    await db.update(goal).set({ droppedAt: new Date() }).where(eq(goal.id, goalId));

    return [...badges, ...(await unlockBadges(userId))];
  });
