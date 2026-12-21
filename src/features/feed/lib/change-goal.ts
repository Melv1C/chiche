import '@tanstack/react-start/server-only';
import { and, eq, inArray } from 'drizzle-orm';

import { periodOn } from '@/features/goals/lib/progress';
import { isReached } from '@/features/goals/lib/target';
import { withGroupEntries } from '@/features/groups/lib/group-entries';
import { db } from '@/lib/db/db';
import { event } from '@/lib/db/event-schema';
import { goal, goalTarget } from '@/lib/db/goal-schema';
import { goalGroup } from '@/lib/db/group-schema';

export type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0];

const readGoal = async (tx: Transaction, goalId: string, day: string) => {
  const goals = await tx.query.goal.findMany({
    where: eq(goal.id, goalId),
    with: { targets: { orderBy: goalTarget.appliesFrom }, entries: true },
  });

  const [found] = await withGroupEntries(goals, tx);

  const progress = periodOn(found, day);

  return {
    isPublic: found.visibility === 'public',
    groupId: found.groupId,
    sharedGroupId: found.groupEntries ? found.groupId : null,
    period: progress.period,
    target: progress.target,
    hasReached: found.direction === 'more' && isReached(progress),
  };
};

/** Run a change to a goal's targets or entries on `day`, and keep its events in step. The members who share a total have one event when they reach it, for the one who did. `isOwn` is false when the new target is not the owner's choice: the feed then does not say that they changed it. */
export const changeGoal = async (
  goalId: string,
  {
    day,
    database = db,
    isOwn = true,
  }: { day: string; database?: Pick<typeof db, 'transaction'>; isOwn?: boolean },
  change: (tx: Transaction) => Promise<void>,
) =>
  database.transaction(async tx => {
    await tx
      .select({ id: goalGroup.id })
      .from(goalGroup)
      .innerJoin(goal, eq(goal.groupId, goalGroup.id))
      .where(and(eq(goal.id, goalId), eq(goalGroup.isShared, true)))
      .for('update', { of: goalGroup });

    await tx.select({ id: goal.id }).from(goal).where(eq(goal.id, goalId)).for('update');

    const before = await readGoal(tx, goalId, day);

    await change(tx);

    const { groupId, sharedGroupId, period, target, hasReached, ...after } = await readGoal(
      tx,
      goalId,
      day,
    );

    const isPublic = before.isPublic && after.isPublic;

    const isSameTotal =
      sharedGroupId === null ? eq(goal.id, goalId) : eq(goal.groupId, sharedGroupId);

    const sameTotal = tx.select({ id: goal.id }).from(goal).where(isSameTotal);

    const isOfPeriod = and(inArray(event.goalId, sameTotal), eq(event.period, period));

    if (before.hasReached && !hasReached) {
      await tx.delete(event).where(isOfPeriod);
    }

    if (!isPublic && groupId === null) {
      return;
    }

    if (isOwn && target !== before.target) {
      await tx
        .insert(event)
        .values({ goalId, isPublic, kind: 'retargeted', target, previousTarget: before.target });
    }

    if (hasReached && !before.hasReached && (await tx.$count(event, isOfPeriod)) === 0) {
      await tx.insert(event).values({ goalId, isPublic, kind: 'reached', period, target });
    }
  });
