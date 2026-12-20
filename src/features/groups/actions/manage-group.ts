import { createServerFn } from '@tanstack/react-start';
import { and, eq, inArray, isNull, ne } from 'drizzle-orm';

import { unlockBadges } from '@/features/badges/lib/unlock-badges';
import { changeGroup } from '@/features/groups/lib/change-group';
import { requireUser } from '@/lib/auth/require-user';
import { db } from '@/lib/db/db';
import { goal } from '@/lib/db/goal-schema';
import { goalGroup } from '@/lib/db/group-schema';
import { GoalIdSchema } from '@/schemas/goal';
import { RemoveMemberSchema } from '@/schemas/group';

const unlockBeforeDrop = async (members: { userId: string }[]) =>
  Promise.all(members.map(async ({ userId }) => unlockBadges(userId)));

/** Replace the link of a group, as its creator. The old one stops working. */
export const replaceLink = createServerFn({ method: 'POST' })
  .validator(GoalIdSchema)
  .handler(async ({ data: { goalId } }) =>
    changeGroup(goalId, async (tx, { groupId }) => {
      await tx
        .update(goalGroup)
        .set({ code: crypto.randomUUID() })
        .where(eq(goalGroup.id, groupId));
    }),
  );

/** Drop the goal of another member, as the creator, and replace the link so that they cannot come back with it. */
export const removeMember = createServerFn({ method: 'POST' })
  .validator(RemoveMemberSchema)
  .handler(async ({ data: { goalId, memberGoalId } }) =>
    changeGroup(goalId, async (tx, { groupId, members }) => {
      await unlockBeforeDrop(members.filter(({ id }) => id === memberGoalId));

      await tx
        .update(goal)
        .set({ droppedAt: new Date() })
        .where(
          and(
            eq(goal.id, memberGoalId),
            eq(goal.groupId, groupId),
            ne(goal.id, goalId),
            isNull(goal.droppedAt),
          ),
        );

      await tx
        .update(goalGroup)
        .set({ code: crypto.randomUUID() })
        .where(eq(goalGroup.id, groupId));
    }),
  );

/** Drop the goal of every member, as the creator. The others get a message that says who stopped it. */
export const stopGroup = createServerFn({ method: 'POST' })
  .validator(GoalIdSchema)
  .handler(async ({ data: { goalId } }) =>
    changeGroup(goalId, async (tx, { userId, members }) => {
      const ids = members.map(({ id }) => id);

      await unlockBeforeDrop(members);

      await tx.update(goal).set({ droppedAt: new Date() }).where(inArray(goal.id, ids));

      await tx
        .update(goal)
        .set({ stoppedBy: userId })
        .where(and(inArray(goal.id, ids), ne(goal.id, goalId)));
    }),
  );

/** Close for good the message that says who stopped a group goal. */
export const closeStoppedGoal = createServerFn({ method: 'POST' })
  .validator(GoalIdSchema)
  .handler(async ({ data: { goalId } }) => {
    const { id: userId } = await requireUser();

    await db
      .update(goal)
      .set({ stoppedBy: null })
      .where(and(eq(goal.id, goalId), eq(goal.userId, userId)));
  });
