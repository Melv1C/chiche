import '@tanstack/react-start/server-only';
import { desc, eq } from 'drizzle-orm';

import { isRunning } from '@/features/goals/lib/goal-season';
import { targetOn } from '@/features/goals/lib/progress';
import { db } from '@/lib/db/db';
import { goal, goalTarget } from '@/lib/db/goal-schema';

import { findMembers } from './members';

/**
 * The target a goal of last year gets once kept: for a group goal, the one the group has this year, if any.
 * A member who left counts only when no one who stayed has kept the goal. `targets` go from oldest to newest.
 */
export const targetToKeep = async (
  {
    groupId,
    targets,
  }: { groupId: string | null; targets: { appliesFrom: string; target: number }[] },
  today: string,
  tx: Pick<typeof db, 'query'> = db,
) => {
  const goals =
    groupId === null
      ? []
      : await tx.query.goal.findMany({
          where: eq(goal.groupId, groupId),
          orderBy: desc(goal.droppedAt),
          with: { targets: { orderBy: goalTarget.appliesFrom } },
        });

  const kept = goals.find(item => isRunning(item, today));

  return targetOn(kept?.targets ?? targets, today);
};

/** Whether the user is the creator of the group: the one who joined first among its members. */
export const isCreatorOf = async (groupId: string, userId: string, today: string) => {
  const members = await findMembers(eq(goal.groupId, groupId), today);

  return members[0]?.userId === userId;
};
