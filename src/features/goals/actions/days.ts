import { createServerFn } from '@tanstack/react-start';
import { and, eq, inArray } from 'drizzle-orm';

import { requireOwnGoal } from '@/features/goals/lib/require-own-goal';
import { brusselsDay, editableDays } from '@/features/goals/lib/season';
import { db } from '@/lib/db/db';
import { entry } from '@/lib/db/goal-schema';
import { GoalIdSchema, SetDaySchema } from '@/schemas/goal';

/** A goal of the signed-in user, with the amount of each day they may still change. */
export const fetchGoal = createServerFn({ method: 'GET' })
  .validator(GoalIdSchema)
  .handler(async ({ data: { goalId } }) => {
    const { title, unit, startDate } = await requireOwnGoal(goalId);

    const today = brusselsDay(new Date());
    const days = editableDays(startDate, today);

    const entries = await db
      .select({ day: entry.day, amount: entry.amount })
      .from(entry)
      .where(and(eq(entry.goalId, goalId), inArray(entry.day, days)));

    const amounts = new Map(entries.map(({ day, amount }) => [day, amount]));

    return {
      title,
      unit,
      startDate,
      today,
      days: days.map(day => ({ day, amount: amounts.get(day) ?? 0 })),
    };
  });

/** Replace the amount of one day. */
export const setDay = createServerFn({ method: 'POST' })
  .validator(SetDaySchema)
  .handler(async ({ data: { goalId, day, amount } }) => {
    const { startDate } = await requireOwnGoal(goalId);

    if (!editableDays(startDate, brusselsDay(new Date())).includes(day)) {
      throw new Error('This day cannot be changed');
    }

    await db
      .insert(entry)
      .values({ goalId, day, amount })
      .onConflictDoUpdate({ target: [entry.goalId, entry.day], set: { amount } });
  });
