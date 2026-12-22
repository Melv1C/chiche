import { redirect } from '@tanstack/react-router';
import { createServerFn } from '@tanstack/react-start';
import { eq } from 'drizzle-orm';

import { unlockBadges } from '@/features/badges/lib/unlock-badges';
import { changeGoal } from '@/features/feed/lib/change-goal';
import { canChangeTarget, editableDays, waitsForChoice } from '@/features/goals/lib/goal-season';
import { goalsWithProgress } from '@/features/goals/lib/goals-with-progress';
import { hueOf } from '@/features/goals/lib/home';
import { currentProgress, targetOn } from '@/features/goals/lib/progress';
import { requireOwnGoal } from '@/features/goals/lib/require-own-goal';
import { brusselsDay, seasonOn } from '@/features/goals/lib/season';
import { isRest, shownTarget } from '@/features/goals/lib/target';
import { fetchGroup } from '@/features/groups/lib/members';
import { db } from '@/lib/db/db';
import { entry } from '@/lib/db/goal-schema';
import { GoalIdSchema, SetDaySchema } from '@/schemas/goal';

const homeProgress = async (goalId: string, userId: string, today: string) => {
  const goals = await goalsWithProgress(userId, today);

  const place = goals.findIndex(({ id }) => id === goalId);

  return {
    hue: hueOf(Math.max(place, 0)),
    progress: goals.find(({ id, hasStarted }) => id === goalId && hasStarted) ?? null,
  };
};

/** A goal of the signed-in user, with their own amount of today’s period and of each day they may still change, its progress as on the home page while it runs, and its group if any. Sends them home when it waits for a choice, or when it is over for good. */
export const fetchGoal = createServerFn({ method: 'GET' })
  .validator(GoalIdSchema)
  .handler(async ({ data: { goalId } }) => {
    const goal = await requireOwnGoal(goalId);

    const {
      userId,
      groupId,
      title,
      unit,
      rhythm,
      direction,
      visibility,
      startDate,
      endDate,
      targets,
    } = goal;

    const today = brusselsDay(new Date());

    const days = editableDays(goal, today);
    const isOver = endDate !== null && endDate < today && days.length === 0;

    if (waitsForChoice(goal, today) || isOver) {
      throw redirect({ to: '/' });
    }

    const entries = await db
      .select({ day: entry.day, amount: entry.amount })
      .from(entry)
      .where(eq(entry.goalId, goalId));

    const amounts = new Map(entries.map(({ day, amount }) => [day, amount]));

    return {
      ...(await homeProgress(goalId, userId, today)),
      title,
      unit,
      rhythm,
      direction,
      visibility,
      amount: currentProgress({ rhythm, endDate, targets, entries }, today).amount,
      target: shownTarget(goal, today),
      startDate,
      endDate,
      isShared: goal.group?.isShared,
      hasFixedTarget: !canChangeTarget(goal, today),
      season: seasonOn(startDate, today),
      today,
      group: groupId === null ? null : await fetchGroup(groupId, userId, today),
      days: days.map(day => ({
        day,
        amount: amounts.get(day) ?? 0,
        target: targetOn(targets, day),
      })),
    };
  });

/** Replace the amount of one day. Returns the badges this unlocks. */
export const setDay = createServerFn({ method: 'POST' })
  .validator(SetDaySchema)
  .handler(async ({ data: { goalId, day, amount } }) => {
    const goal = await requireOwnGoal(goalId);

    const isEditable = editableDays(goal, brusselsDay(new Date())).includes(day);

    if (!isEditable || isRest({ ...goal, target: targetOn(goal.targets, day) })) {
      throw new Error('This day cannot be changed');
    }

    await changeGoal(goalId, { day }, async tx => {
      await tx
        .insert(entry)
        .values({ goalId, day, amount })
        .onConflictDoUpdate({ target: [entry.goalId, entry.day], set: { amount } });
    });

    return unlockBadges(goal.userId);
  });
