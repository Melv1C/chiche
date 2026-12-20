import { createServerFn } from '@tanstack/react-start';
import { and, eq, gte, isNull, sql } from 'drizzle-orm';

import { unlockBadges } from '@/features/badges/lib/unlock-badges';
import { changeGoal } from '@/features/feed/lib/change-goal';
import { acceptsEntries, waitsForChoice } from '@/features/goals/lib/goal-season';
import { goalsWithProgress } from '@/features/goals/lib/goals-with-progress';
import { targetOn } from '@/features/goals/lib/progress';
import { requireOwnGoal } from '@/features/goals/lib/require-own-goal';
import { brusselsDay, seasonsOpenOn, startDateIn, yearOf } from '@/features/goals/lib/season';
import { requireUser } from '@/lib/auth/require-user';
import { db } from '@/lib/db/db';
import { event } from '@/lib/db/event-schema';
import { entry, goal, goalTarget } from '@/lib/db/goal-schema';
import { GoalIdSchema, NewGoalSchema, UndoOneSchema } from '@/schemas/goal';

const goalsToChoose = async (userId: string, today: string) => {
  const goals = await db.query.goal.findMany({
    where: and(eq(goal.userId, userId), isNull(goal.droppedAt)),
    orderBy: goal.createdAt,
    with: { targets: { orderBy: goalTarget.appliesFrom } },
  });

  return goals
    .filter(item => waitsForChoice(item, today))
    .map(({ id, title, unit, rhythm, visibility, targets }) => ({
      id,
      title,
      unit,
      rhythm,
      visibility,
      target: targetOn(targets, today),
      season: yearOf(today) - 1,
    }));
};

/** The signed-in user's name, goals of this season and the next with today's progress, and goals of last year to keep or drop. */
export const fetchHome = createServerFn({ method: 'GET' }).handler(async () => {
  const user = await requireUser();

  const today = brusselsDay(new Date());

  return {
    name: user.name,
    today,
    goals: await goalsWithProgress(user.id, today),
    toChoose: await goalsToChoose(user.id, today),
  };
});

/** The years the signed-in user may create a goal for. */
export const fetchOpenSeasons = createServerFn({ method: 'GET' }).handler(async () => {
  await requireUser();

  return seasonsOpenOn(brusselsDay(new Date()));
});

/** Create a goal. Returns the badges this unlocks. */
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

      if (values.visibility === 'public') {
        await tx.insert(event).values({ goalId, kind: 'created', target });
      }
    });

    return unlockBadges(userId);
  });

/** Add 1 to today's entry. Returns the badges this unlocks, and the day, which an undo needs: midnight may pass in between. */
export const addOne = createServerFn({ method: 'POST' })
  .validator(GoalIdSchema)
  .handler(async ({ data: { goalId } }) => {
    const found = await requireOwnGoal(goalId);

    const day = brusselsDay(new Date());

    if (!acceptsEntries(found, day)) {
      throw new Error('This goal takes no entry today');
    }

    await changeGoal(goalId, day, async tx => {
      await tx
        .insert(entry)
        .values({ goalId, day, amount: 1 })
        .onConflictDoUpdate({
          target: [entry.goalId, entry.day],
          set: { amount: sql`${entry.amount} + 1` },
        });
    });

    return { day, badges: await unlockBadges(found.userId) };
  });

/** Take back the 1 that `addOne` added on `day`. */
export const undoOne = createServerFn({ method: 'POST' })
  .validator(UndoOneSchema)
  .handler(async ({ data: { goalId, day } }) => {
    await requireOwnGoal(goalId);

    await changeGoal(goalId, day, async tx => {
      await tx
        .update(entry)
        .set({ amount: sql`${entry.amount} - 1` })
        .where(and(eq(entry.goalId, goalId), eq(entry.day, day), gte(entry.amount, 1)));
    });
  });
