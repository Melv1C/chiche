import '@tanstack/react-start/server-only';
import { and, eq, isNull } from 'drizzle-orm';

import { requireUser } from '@/lib/auth/require-user';
import { db } from '@/lib/db/db';
import { goal, goalTarget } from '@/lib/db/goal-schema';

/** The goal and its targets, from oldest to newest, only when it belongs to the signed-in user, who has not dropped it. */
export const requireOwnGoal = async (goalId: string) => {
  const { id: userId } = await requireUser();

  const found = await db.query.goal.findFirst({
    where: and(eq(goal.id, goalId), eq(goal.userId, userId), isNull(goal.droppedAt)),
    with: {
      targets: { orderBy: goalTarget.appliesFrom },
      group: { columns: { isShared: true } },
    },
  });

  if (!found) {
    throw new Error('Goal not found');
  }

  return found;
};
