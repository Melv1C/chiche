import '@tanstack/react-start/server-only';
import { and, eq } from 'drizzle-orm';

import { periodOn } from '@/features/goals/lib/progress';
import { isReached } from '@/features/goals/lib/target';
import { db } from '@/lib/db/db';
import { event } from '@/lib/db/event-schema';
import { goal, goalTarget } from '@/lib/db/goal-schema';

export type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0];

const readGoal = async (tx: Transaction, goalId: string, day: string) => {
  const [found] = await tx.query.goal.findMany({
    where: eq(goal.id, goalId),
    with: { targets: { orderBy: goalTarget.appliesFrom }, entries: true },
  });

  const progress = periodOn(found, day);

  return {
    isPublic: found.visibility === 'public',
    isInGroup: found.groupId !== null,
    period: progress.period,
    target: progress.target,
    hasReached: isReached(progress),
  };
};

/** Run a change to a goal's targets or entries on `day`, and keep its events in step. `isOwn` is false when the new target is not the owner's choice: the feed then does not say that they changed it. */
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
    await tx.select({ id: goal.id }).from(goal).where(eq(goal.id, goalId)).for('update');

    const before = await readGoal(tx, goalId, day);

    await change(tx);

    const { isInGroup, period, target, hasReached, ...after } = await readGoal(tx, goalId, day);

    const isPublic = before.isPublic && after.isPublic;

    if (!hasReached) {
      await tx.delete(event).where(and(eq(event.goalId, goalId), eq(event.period, period)));
    }

    if (!isPublic && !isInGroup) {
      return;
    }

    if (isOwn && target !== before.target) {
      await tx
        .insert(event)
        .values({ goalId, isPublic, kind: 'retargeted', target, previousTarget: before.target });
    }

    if (hasReached && !before.hasReached) {
      await tx.insert(event).values({ goalId, isPublic, kind: 'reached', period, target });
    }
  });
