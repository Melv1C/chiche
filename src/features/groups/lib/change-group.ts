import '@tanstack/react-start/server-only';
import { eq } from 'drizzle-orm';

import { unlockBadges } from '@/features/badges/lib/unlock-badges';
import type { Transaction } from '@/features/feed/lib/change-goal';
import { requireOwnGoal } from '@/features/goals/lib/require-own-goal';
import { brusselsDay } from '@/features/goals/lib/season';
import { db } from '@/lib/db/db';
import { goal } from '@/lib/db/goal-schema';
import { goalGroup } from '@/lib/db/group-schema';

import { findMembers } from './members';

/** Make the other changes to a group and the arrivals wait until the transaction ends. */
export const lockGroup = async (groupId: string, tx: Transaction) => {
  await tx.select().from(goalGroup).where(eq(goalGroup.id, groupId)).for('update');
};

/** Run a change to the group of the signed-in user's goal, only when they are its creator. Returns the badges this unlocks, and first those the others have earned for them in a shared total, which the change may drop. */
export const changeGroup = async (
  goalId: string,
  change: (
    tx: Transaction,
    group: { groupId: string; userId: string; members: Awaited<ReturnType<typeof findMembers>> },
  ) => Promise<void>,
) => {
  const { userId, groupId } = await requireOwnGoal(goalId);

  if (groupId === null) {
    throw new Error('This goal has no group');
  }

  const badges = await db.transaction(async tx => {
    await lockGroup(groupId, tx);

    const members = await findMembers(eq(goal.groupId, groupId), brusselsDay(new Date()), tx);

    if (members.at(0)?.id !== goalId) {
      throw new Error('Only the creator can change the group');
    }

    const pending = await unlockBadges(userId);

    await change(tx, { groupId, userId, members });

    return pending;
  });

  return [...badges, ...(await unlockBadges(userId))];
};
