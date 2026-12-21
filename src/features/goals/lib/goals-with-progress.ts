import '@tanstack/react-start/server-only';
import { and, eq, gte, inArray, isNull, or, type SQL } from 'drizzle-orm';

import { currentChallenge } from '@/features/goals/lib/challenge';
import { acceptsEntries } from '@/features/goals/lib/goal-season';
import { limitStreaks } from '@/features/goals/lib/limit-streaks';
import { currentProgress, currentStreak, currentWeek } from '@/features/goals/lib/progress';
import { seasonOn } from '@/features/goals/lib/season';
import { currentShare } from '@/features/goals/lib/share';
import { shownTarget } from '@/features/goals/lib/target';
import { withGroupEntries } from '@/features/groups/lib/group-entries';
import { db } from '@/lib/db/db';
import { goal, goalTarget } from '@/lib/db/goal-schema';

/** A user's goals of this season and the next that match `filter`, with today's progress, and the user's share of a shared total. A goal of last year counts once kept, one with an end date until its last day. */
export const goalsWithProgress = async (userId: string, today: string, filter?: SQL) => {
  const seasonStart = `${today.slice(0, 4)}-01-01`;

  const inSeason = db
    .select({ id: goalTarget.goalId })
    .from(goalTarget)
    .where(gte(goalTarget.appliesFrom, seasonStart));

  const isGoalInSeason = and(isNull(goal.endDate), inArray(goal.id, inSeason));
  const isCurrent = or(isGoalInSeason, gte(goal.endDate, today));

  const found = await db.query.goal.findMany({
    where: and(eq(goal.userId, userId), isCurrent, isNull(goal.droppedAt), filter),
    orderBy: goal.createdAt,
    with: { targets: { orderBy: goalTarget.appliesFrom }, entries: true },
  });

  const goals = await withGroupEntries(found);

  return goals.map(item => ({
    id: item.id,
    title: item.title,
    unit: item.unit,
    rhythm: item.rhythm,
    direction: item.direction,
    startDate: item.startDate,
    endDate: item.endDate,
    season: seasonOn(item.startDate, today),
    hasStarted: acceptsEntries(item, today),
    amount: currentProgress(item, today).amount,
    isShared: item.groupEntries !== undefined,
    share: currentShare(item, today),
    target: shownTarget(item, today),
    streak: currentStreak(item, today),
    limitStreaks: limitStreaks(item, today),
    week: currentWeek(item, today),
    challenge: currentChallenge(item, today),
  }));
};
