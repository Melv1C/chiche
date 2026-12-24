import '@tanstack/react-start/server-only';
import { and, eq, isNull } from 'drizzle-orm';

import { brusselsDay } from '@/features/goals/lib/season';
import { withGroupEntries } from '@/features/groups/lib/group-entries';
import { badge } from '@/lib/db/badge-schema';
import { db } from '@/lib/db/db';
import { event } from '@/lib/db/event-schema';
import { friendship } from '@/lib/db/friend-schema';
import { goal, goalTarget } from '@/lib/db/goal-schema';

import { BADGES, earnedBadges } from './badges';

const saveBadges = async (userId: string) => {
  const found = await db.query.goal.findMany({
    where: and(eq(goal.userId, userId), isNull(goal.droppedAt)),
    orderBy: goal.createdAt,
    with: { targets: { orderBy: goalTarget.appliesFrom }, entries: true },
  });

  const goals = await withGroupEntries(found);

  const friends = await db.$count(friendship, eq(friendship.userId, userId));

  const earned = earnedBadges(goals, brusselsDay(new Date()), friends > 0);

  if (earned.length === 0) {
    return [];
  }

  const ids = await db.transaction(async tx => {
    const unlocked = await tx
      .insert(badge)
      .values(
        earned.map(({ badge: id, goalIds }) => ({ userId, badge: id, goalId: goalIds.at(0) })),
      )
      .onConflictDoNothing()
      .returning({ id: badge.badge });

    const unlockedIds = new Set(unlocked.map(({ id }) => id));

    const privateIds = new Set(
      goals.filter(({ visibility }) => visibility === 'private').map(({ id }) => id),
    );

    const groupGoalIds = new Set(
      goals.filter(({ groupId }) => groupId !== null).map(({ id }) => id),
    );

    const events = earned
      .filter(({ badge: id, goalIds }) => unlockedIds.has(id) && goalIds.length > 0)
      .map(({ badge: id, goalIds: [goalId, ...otherGoalIds] }) => ({
        goalId,
        otherGoalIds,
        isPublic: ![goalId, ...otherGoalIds].some(earnerId => privateIds.has(earnerId)),
        kind: 'badge' as const,
        badge: id,
      }))
      .filter(
        ({ goalId, otherGoalIds, isPublic }) =>
          isPublic || (groupGoalIds.has(goalId) && otherGoalIds.every(id => id === goalId)),
      );

    if (events.length > 0) {
      await tx.insert(event).values(events);
    }

    return unlockedIds;
  });

  return BADGES.filter(({ id }) => ids.has(id)).map(({ id, name, mark }) => ({ id, name, mark }));
};

/**
 * Unlock the badges the user has earned. Returns the new ones, to announce. Log a failure, never
 * throw it: the user's action is already saved, and the next one unlocks what this one missed.
 */
export const unlockBadges = async (userId: string) => {
  try {
    return await saveBadges(userId);
  } catch (error) {
    console.error(error);

    return [];
  }
};
