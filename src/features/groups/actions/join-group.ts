import { createServerFn } from '@tanstack/react-start';
import { eq } from 'drizzle-orm';

import { unlockBadges } from '@/features/badges/lib/unlock-badges';
import { insertGoal } from '@/features/goals/lib/insert-goal';
import { groupToJoin } from '@/features/groups/lib/members';
import { requireUser } from '@/lib/auth/require-user';
import { db } from '@/lib/db/db';
import { goalGroup } from '@/lib/db/group-schema';
import { JoinGroupSchema } from '@/schemas/group';

/** Give the signed-in user their own goal in the link's group. Returns it with the badges this unlocks, or null when they cannot join. */
export const joinGroup = createServerFn({ method: 'POST' })
  .validator(JoinGroupSchema)
  .handler(async ({ data: { code, visibility } }) => {
    const { id: userId } = await requireUser();

    const goalId = await db.transaction(async tx => {
      const groups = await tx
        .select({ id: goalGroup.id })
        .from(goalGroup)
        .where(eq(goalGroup.code, code))
        .for('update');

      const group = groups.at(0);

      if (!group) {
        return null;
      }

      const found = await groupToJoin(group.id, userId, tx);

      if (found.status !== 'open') {
        return null;
      }

      const { title, unit, rhythm, direction, startDate, endDate, target, targets } = found;

      return insertGoal(
        {
          userId,
          groupId: group.id,
          title,
          unit,
          rhythm,
          direction,
          visibility,
          startDate,
          endDate,
        },
        endDate === null ? [{ appliesFrom: startDate, target }] : targets,
        tx,
      );
    });

    return goalId === null ? null : { goalId, badges: await unlockBadges(userId) };
  });
