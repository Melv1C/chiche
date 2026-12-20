import '@tanstack/react-start/server-only';
import { and, eq, isNull } from 'drizzle-orm';

import { brusselsDay } from '@/features/goals/lib/season';
import { badge } from '@/lib/db/badge-schema';
import { db } from '@/lib/db/db';
import { goal, goalTarget } from '@/lib/db/goal-schema';

import { BADGES, earnedBadges } from './badges';

/** Unlock the badges the user has earned. Returns the new ones, to announce. */
export const unlockBadges = async (userId: string) => {
  const goals = await db.query.goal.findMany({
    where: and(eq(goal.userId, userId), isNull(goal.droppedAt)),
    orderBy: goal.createdAt,
    with: { targets: { orderBy: goalTarget.appliesFrom }, entries: true },
  });

  const earned = earnedBadges(goals, brusselsDay(new Date()));

  if (earned.length === 0) {
    return [];
  }

  const unlocked = await db
    .insert(badge)
    .values(earned.map(({ badge: id, goalId }) => ({ userId, badge: id, goalId })))
    .onConflictDoNothing()
    .returning({ id: badge.badge });

  const ids = new Set(unlocked.map(({ id }) => id));

  return BADGES.filter(({ id }) => ids.has(id)).map(({ id, name, mark }) => ({ id, name, mark }));
};
