import '@tanstack/react-start/server-only';
import { targetOn } from '@/features/goals/lib/progress';
import { db } from '@/lib/db/db';
import { event } from '@/lib/db/event-schema';
import { goal, goalTarget } from '@/lib/db/goal-schema';
import { goalGroup } from '@/lib/db/group-schema';

/** Save a new goal with its targets, from oldest to newest, and tell friends when it is public, and its group if any. Returns its id. */
export const insertGoal = async (
  values: typeof goal.$inferInsert,
  targets: { appliesFrom: string; target: number }[],
  database: Pick<typeof db, 'transaction'> = db,
) =>
  database.transaction(async tx => {
    const [{ goalId }] = await tx.insert(goal).values(values).returning({ goalId: goal.id });

    await tx.insert(goalTarget).values(targets.map(target => ({ goalId, ...target })));

    const isPublic = values.visibility === 'public';

    if (isPublic || values.groupId) {
      await tx.insert(event).values({
        goalId,
        isPublic,
        kind: 'created',
        target: targetOn(targets, values.startDate),
      });
    }

    return goalId;
  });

/** Save a new goal, alone or with the group it starts. Returns its id. */
export const insertNewGoal = async (
  {
    membership,
    isShared,
    ...values
  }: typeof goal.$inferInsert & { membership: 'solo' | 'group'; isShared?: boolean },
  targets: Parameters<typeof insertGoal>[1],
) =>
  db.transaction(async tx => {
    const [group] =
      membership === 'group'
        ? await tx.insert(goalGroup).values({ code: crypto.randomUUID(), isShared }).returning()
        : [];

    return insertGoal({ ...values, groupId: group?.id }, targets, tx);
  });
