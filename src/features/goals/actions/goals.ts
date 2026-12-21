import { createServerFn } from '@tanstack/react-start';
import { and, eq, gte, isNull, lt, sql } from 'drizzle-orm';

import { unlockBadges } from '@/features/badges/lib/unlock-badges';
import { changeGoal } from '@/features/feed/lib/change-goal';
import { finalScore } from '@/features/goals/lib/finished-challenge';
import {
  acceptsEntries,
  editableDays,
  isChallenge,
  waitsForChoice,
} from '@/features/goals/lib/goal-season';
import { goalsWithProgress } from '@/features/goals/lib/goals-with-progress';
import { insertNewGoal } from '@/features/goals/lib/insert-goal';
import { periodOn, targetOn } from '@/features/goals/lib/progress';
import { requireOwnGoal } from '@/features/goals/lib/require-own-goal';
import { brusselsDay, seasonsOpenOn, startDateIn, yearOf } from '@/features/goals/lib/season';
import { countOthers, fetchGroup } from '@/features/groups/lib/members';
import { isCreatorOf, targetToKeep } from '@/features/groups/lib/new-year';
import { requireUser } from '@/lib/auth/require-user';
import { db } from '@/lib/db/db';
import { entry, goal, goalTarget } from '@/lib/db/goal-schema';
import { user } from '@/lib/db/schema';
import { AddSchema, UndoAddSchema } from '@/schemas/goal';
import { CreateGoalSchema } from '@/schemas/new-goal';

const goalsToChoose = async (userId: string, today: string) => {
  const goals = await db.query.goal.findMany({
    where: and(eq(goal.userId, userId), isNull(goal.droppedAt)),
    orderBy: goal.createdAt,
    with: {
      targets: { orderBy: goalTarget.appliesFrom },
      group: { columns: { isShared: true } },
    },
  });

  return Promise.all(
    goals
      .filter(item => waitsForChoice(item, today))
      .map(async ({ id, title, unit, rhythm, direction, visibility, targets, groupId, group }) => ({
        id,
        title,
        unit,
        rhythm,
        direction,
        visibility,
        target: await targetToKeep({ groupId, targets }, today),
        season: yearOf(today) - 1,
        isShared: group?.isShared,
        group: groupId === null ? null : { isCreator: await isCreatorOf(groupId, userId, today) },
      })),
  );
};

type FinishedGoal = typeof goal.$inferSelect & { targets: Parameters<typeof targetOn>[0] };

const stoppedGoals = async (userId: string) =>
  db
    .select({ id: goal.id, title: goal.title, name: user.name })
    .from(goal)
    .innerJoin(user, eq(user.id, goal.stoppedBy))
    .where(eq(goal.userId, userId))
    .orderBy(goal.droppedAt);

const finalTotal = async ({ groupId, userId, rhythm, endDate, targets }: FinishedGoal) => {
  if (groupId === null || endDate === null || isChallenge({ rhythm, endDate })) {
    return null;
  }

  const { total, members, formerShare } = await fetchGroup(groupId, userId, endDate);

  return {
    amount: total ?? 0,
    target: targetOn(targets, endDate),
    formerShare,
    shares: members.map(({ id, name, isMe, progress }) => ({
      id,
      name,
      isMe,
      amount: progress.amount,
    })),
  };
};

const openSummaries = async (userId: string, today: string) => {
  const finished = await db.query.goal.findMany({
    where: and(
      eq(goal.userId, userId),
      lt(goal.endDate, today),
      isNull(goal.summaryClosedAt),
      isNull(goal.droppedAt),
    ),
    orderBy: goal.endDate,
    with: { targets: { orderBy: goalTarget.appliesFrom }, entries: true },
  });

  return Promise.all(
    finished.map(async item => ({
      id: item.id,
      title: item.title,
      unit: item.unit,
      rhythm: item.rhythm,
      isEditable: editableDays(item, today).length > 0,
      score: finalScore(item),
      total: await finalTotal(item),
    })),
  );
};

/** The signed-in user's name, goals of this season and the next with today's progress, goals of last year to keep or drop, finished challenges and totals whose summary is open, and group goals that someone else stopped. */
export const fetchHome = createServerFn({ method: 'GET' }).handler(async () => {
  const { id: userId, name } = await requireUser();

  const today = brusselsDay(new Date());

  const goals = await goalsWithProgress(userId, today);

  const others = await countOthers(userId, today);

  return {
    name,
    today,
    goals: goals.map(item => Object.assign(item, { others: others.get(item.id) })),
    toChoose: await goalsToChoose(userId, today),
    summaries: await openSummaries(userId, today),
    stopped: await stoppedGoals(userId),
  };
});

/** Create a goal, alone or with its group. Returns it with the badges this unlocks. */
export const createGoal = createServerFn({ method: 'POST' })
  .validator(CreateGoalSchema)
  .handler(async ({ data: { target, year, progress, startDate, endDate, ...values } }) => {
    const { id: userId } = await requireUser();

    const today = brusselsDay(new Date());
    const seasons = seasonsOpenOn(today);
    const season = year ?? seasons[0];

    if (!seasons.includes(season)) {
      throw new Error('This season is not open');
    }

    const isShared = progress === 'shared';

    if (isShared && (values.membership === 'solo' || values.rhythm !== 'yearly')) {
      throw new Error('Only a yearly goal in a group has a shared total');
    }

    if ((startDate === undefined) !== (endDate === undefined) || (endDate && !isShared)) {
      throw new Error('Only a shared total goes from one date to another');
    }

    const firstDay = startDate ?? startDateIn(season, today);

    const goalId = await insertNewGoal(
      { ...values, isShared, userId, startDate: firstDay, endDate },
      [{ appliesFrom: firstDay, target }],
    );

    return { goalId, badges: await unlockBadges(userId) };
  });

/** Add to today's entry. Returns the badges this unlocks, and what an undo needs: the amount added, and the day, since midnight may pass in between. */
export const addToday = createServerFn({ method: 'POST' })
  .validator(AddSchema)
  .handler(async ({ data: { goalId, added } }) => {
    const found = await requireOwnGoal(goalId);

    const day = brusselsDay(new Date());

    if (!acceptsEntries(found, day)) {
      throw new Error('This goal takes no entry today');
    }

    let amount = 1;

    await changeGoal(goalId, { day }, async tx => {
      if (added === 'missing') {
        const entries = await tx.select().from(entry).where(eq(entry.goalId, goalId));

        const progress = periodOn({ ...found, entries }, day);

        amount = Math.max(progress.target - progress.amount, 0);
      }

      await tx
        .insert(entry)
        .values({ goalId, day, amount })
        .onConflictDoUpdate({
          target: [entry.goalId, entry.day],
          set: { amount: sql`${entry.amount} + ${amount}` },
        });
    });

    return { day, amount, badges: await unlockBadges(found.userId) };
  });

/** Take back the amount that `addToday` added on `day`. */
export const undoAdd = createServerFn({ method: 'POST' })
  .validator(UndoAddSchema)
  .handler(async ({ data: { goalId, day, amount } }) => {
    await requireOwnGoal(goalId);

    await changeGoal(goalId, { day }, async tx => {
      await tx
        .update(entry)
        .set({ amount: sql`${entry.amount} - ${amount}` })
        .where(and(eq(entry.goalId, goalId), eq(entry.day, day), gte(entry.amount, amount)));
    });
  });
