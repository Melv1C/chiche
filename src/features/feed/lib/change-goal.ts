import '@tanstack/react-start/server-only';
import { and, eq } from 'drizzle-orm';

import { periodOn } from '@/features/goals/lib/progress';
import { db } from '@/lib/db/db';
import { event } from '@/lib/db/event-schema';
import { goal, goalTarget } from '@/lib/db/goal-schema';

type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0];

const readGoal = async (tx: Transaction, goalId: string, day: string) => {
  const [found] = await tx.query.goal.findMany({
    where: eq(goal.id, goalId),
    with: { targets: { orderBy: goalTarget.appliesFrom }, entries: true },
  });

  const { period, amount, target } = periodOn(found, day);

  return { isPublic: found.visibility === 'public', period, target, isReached: amount >= target };
};

/** Run a change to a goal's targets or entries on `day`, and keep its events in step. */
export const changeGoal = async (
  goalId: string,
  day: string,
  change: (tx: Transaction) => Promise<void>,
) =>
  db.transaction(async tx => {
    await tx.select({ id: goal.id }).from(goal).where(eq(goal.id, goalId)).for('update');

    const before = await readGoal(tx, goalId, day);

    await change(tx);

    const { isPublic, period, target, isReached } = await readGoal(tx, goalId, day);

    if (!isReached) {
      await tx.delete(event).where(and(eq(event.goalId, goalId), eq(event.period, period)));
    }

    if (!before.isPublic || !isPublic) {
      return;
    }

    if (target !== before.target) {
      await tx
        .insert(event)
        .values({ goalId, kind: 'retargeted', target, previousTarget: before.target });
    }

    if (isReached && !before.isReached) {
      await tx.insert(event).values({ goalId, kind: 'reached', period, target });
    }
  });
