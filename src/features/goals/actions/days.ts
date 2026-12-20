import { createServerFn } from '@tanstack/react-start';
import { and, eq, inArray } from 'drizzle-orm';

import { unlockBadges } from '@/features/badges/lib/unlock-badges';
import { changeGoal } from '@/features/feed/lib/change-goal';
import { targetOn } from '@/features/goals/lib/progress';
import { requireOwnGoal } from '@/features/goals/lib/require-own-goal';
import { brusselsDay, editableDays } from '@/features/goals/lib/season';
import { db } from '@/lib/db/db';
import { entry, goalTarget } from '@/lib/db/goal-schema';
import { GoalIdSchema, SetDaySchema } from '@/schemas/goal';

/** A goal of the signed-in user, with the amount of each day they may still change. */
export const fetchGoal = createServerFn({ method: 'GET' })
  .validator(GoalIdSchema)
  .handler(async ({ data: { goalId } }) => {
    const { title, unit, rhythm, visibility, startDate } = await requireOwnGoal(goalId);

    const today = brusselsDay(new Date());
    const days = editableDays(startDate, today);

    const entries = await db
      .select({ day: entry.day, amount: entry.amount })
      .from(entry)
      .where(and(eq(entry.goalId, goalId), inArray(entry.day, days)));

    const targets = await db.query.goalTarget.findMany({
      where: eq(goalTarget.goalId, goalId),
      orderBy: goalTarget.appliesFrom,
    });

    const amounts = new Map(entries.map(({ day, amount }) => [day, amount]));

    return {
      title,
      unit,
      rhythm,
      visibility,
      target: targetOn(targets, today),
      startDate,
      today,
      days: days.map(day => ({ day, amount: amounts.get(day) ?? 0 })),
    };
  });

/** Replace the amount of one day. Returns the badges this unlocks. */
export const setDay = createServerFn({ method: 'POST' })
  .validator(SetDaySchema)
  .handler(async ({ data: { goalId, day, amount } }) => {
    const { startDate, userId } = await requireOwnGoal(goalId);

    if (!editableDays(startDate, brusselsDay(new Date())).includes(day)) {
      throw new Error('This day cannot be changed');
    }

    await changeGoal(goalId, day, async tx => {
      await tx
        .insert(entry)
        .values({ goalId, day, amount })
        .onConflictDoUpdate({ target: [entry.goalId, entry.day], set: { amount } });
    });

    return unlockBadges(userId);
  });
