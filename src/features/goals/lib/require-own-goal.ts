import '@tanstack/react-start/server-only';
import { and, eq } from 'drizzle-orm';

import { requireUser } from '@/lib/auth/require-user';
import { db } from '@/lib/db/db';
import { goal } from '@/lib/db/goal-schema';

/** The goal, only when it belongs to the signed-in user. */
export const requireOwnGoal = async (goalId: string) => {
  const { id: userId } = await requireUser();

  const found = await db.query.goal.findFirst({
    where: and(eq(goal.id, goalId), eq(goal.userId, userId)),
  });

  if (!found) {
    throw new Error('Goal not found');
  }

  return found;
};
