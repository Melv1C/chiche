import { createServerFn } from '@tanstack/react-start';
import { and, eq, gte, sql } from 'drizzle-orm';

import { currentProgress } from '@/features/goals/lib/progress';
import {
  acceptsEntries,
  brusselsDay,
  seasonsOpenOn,
  startDateIn,
} from '@/features/goals/lib/season';
import { requireUser } from '@/lib/auth/require-user';
import { db } from '@/lib/db/db';
import { entry, goal, goalTarget } from '@/lib/db/goal-schema';
import { AddOneSchema, NewGoalSchema, UndoOneSchema } from '@/schemas/goal';

const requireOwnGoal = async (goalId: string) => {
  const { id: userId } = await requireUser();

  const found = await db.query.goal.findFirst({
    where: and(eq(goal.id, goalId), eq(goal.userId, userId)),
  });

  if (!found) {
    throw new Error('Goal not found');
  }

  return found;
};

/** The signed-in user's name and goals of this season and the next, with today's progress. */
export const fetchHome = createServerFn({ method: 'GET' }).handler(async () => {
  const user = await requireUser();

  const today = brusselsDay(new Date());

  const seasonStart = `${today.slice(0, 4)}-01-01`;

  const goals = await db.query.goal.findMany({
    where: and(eq(goal.userId, user.id), gte(goal.startDate, seasonStart)),
    orderBy: goal.createdAt,
    with: { targets: { orderBy: goalTarget.appliesFrom }, entries: true },
  });

  return {
    name: user.name,
    today,
    goals: goals.map(item => {
      const { amount, target } = currentProgress(item, today);

      return {
        id: item.id,
        title: item.title,
        unit: item.unit,
        rhythm: item.rhythm,
        startDate: item.startDate,
        hasStarted: acceptsEntries(item.startDate, today),
        amount,
        target,
      };
    }),
  };
});

/** The years the signed-in user may create a goal for. */
export const fetchOpenSeasons = createServerFn({ method: 'GET' }).handler(async () => {
  await requireUser();

  return seasonsOpenOn(brusselsDay(new Date()));
});

export const createGoal = createServerFn({ method: 'POST' })
  .validator(NewGoalSchema)
  .handler(async ({ data: { target, year, ...values } }) => {
    const { id: userId } = await requireUser();

    const today = brusselsDay(new Date());
    const seasons = seasonsOpenOn(today);
    const season = year ?? seasons[0];

    if (!seasons.includes(season)) {
      throw new Error('This season is not open');
    }

    const startDate = startDateIn(season, today);

    await db.transaction(async tx => {
      const [{ goalId }] = await tx
        .insert(goal)
        .values({ ...values, userId, startDate })
        .returning({ goalId: goal.id });

      await tx.insert(goalTarget).values({ goalId, appliesFrom: startDate, target });
    });
  });

/** Add 1 to today's entry. Returns the day, which an undo needs: midnight may pass in between. */
export const addOne = createServerFn({ method: 'POST' })
  .validator(AddOneSchema)
  .handler(async ({ data: { goalId } }) => {
    const { startDate } = await requireOwnGoal(goalId);

    const day = brusselsDay(new Date());

    if (!acceptsEntries(startDate, day)) {
      throw new Error('This goal takes no entry today');
    }

    await db
      .insert(entry)
      .values({ goalId, day, amount: 1 })
      .onConflictDoUpdate({
        target: [entry.goalId, entry.day],
        set: { amount: sql`${entry.amount} + 1` },
      });

    return day;
  });

/** Take back the 1 that `addOne` added on `day`. */
export const undoOne = createServerFn({ method: 'POST' })
  .validator(UndoOneSchema)
  .handler(async ({ data: { goalId, day } }) => {
    await requireOwnGoal(goalId);

    await db
      .update(entry)
      .set({ amount: sql`${entry.amount} - 1` })
      .where(and(eq(entry.goalId, goalId), eq(entry.day, day), gte(entry.amount, 1)));
  });
