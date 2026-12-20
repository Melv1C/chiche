import '@tanstack/react-start/server-only';
import { and, eq, gte, isNull, type SQL } from 'drizzle-orm';

import { currentProgress, currentStreak, currentWeek } from '@/features/goals/lib/progress';
import { acceptsEntries } from '@/features/goals/lib/season';
import { db } from '@/lib/db/db';
import { goal, goalTarget } from '@/lib/db/goal-schema';

/** A user's goals of this season and the next that match `filter`, with today's progress. */
export const goalsWithProgress = async (userId: string, today: string, filter?: SQL) => {
  const seasonStart = `${today.slice(0, 4)}-01-01`;

  const goals = await db.query.goal.findMany({
    where: and(
      eq(goal.userId, userId),
      gte(goal.startDate, seasonStart),
      isNull(goal.droppedAt),
      filter,
    ),
    orderBy: goal.createdAt,
    with: { targets: { orderBy: goalTarget.appliesFrom }, entries: true },
  });

  return goals.map(item => {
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
      streak: currentStreak(item, today),
      week: currentWeek(item, today),
    };
  });
};
