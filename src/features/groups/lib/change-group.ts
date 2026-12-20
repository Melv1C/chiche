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

/** Run a change to the group of the signed-in user's goal, only when they are its creator. Members first get the badges that the entries of others earned for them in a shared total, since the change may drop their goal or raise its target. Returns the badges this unlocks for the creator. */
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

  const filter = eq(goal.groupId, groupId);
  const today = brusselsDay(new Date());

  const creatorFirst = await findMembers(filter, today);

  // WARNING: not in the transaction, which would wait for a second connection while it holds one
  const [badges] = await Promise.all(creatorFirst.map(async item => unlockBadges(item.userId)));

  await db.transaction(async tx => {
    await lockGroup(groupId, tx);

    const members = await findMembers(filter, today, tx);

    if (members.at(0)?.id !== goalId) {
      throw new Error('Only the creator can change the group');
    }

    await change(tx, { groupId, userId, members });
  });

  return [...badges, ...(await unlockBadges(userId))];
};
