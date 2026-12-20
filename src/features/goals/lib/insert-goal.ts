import '@tanstack/react-start/server-only';
import { db } from '@/lib/db/db';
import { event } from '@/lib/db/event-schema';
import { goal, goalTarget } from '@/lib/db/goal-schema';

/** Save a new goal with its targets, from oldest to newest, and tell friends when it is public. Returns its id. */
export const insertGoal = async (
  values: typeof goal.$inferInsert,
  targets: { appliesFrom: string; target: number }[],
  database: Pick<typeof db, 'transaction'> = db,
) =>
  database.transaction(async tx => {
    const [{ goalId }] = await tx.insert(goal).values(values).returning({ goalId: goal.id });

    await tx.insert(goalTarget).values(targets.map(target => ({ goalId, ...target })));

    if (values.visibility === 'public') {
      await tx.insert(event).values({ goalId, kind: 'created', target: targets[0].target });
    }

    return goalId;
  });
