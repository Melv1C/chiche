import '@tanstack/react-start/server-only';
import { and, eq, inArray, isNotNull, isNull, lt, notInArray, or } from 'drizzle-orm';

import { friendsOf } from '@/features/friends/lib/friends-of';
import { finalScore } from '@/features/goals/lib/finished-challenge';
import { addDays, brusselsDay } from '@/features/goals/lib/season';
import { groupsOf } from '@/features/groups/lib/members';
import { db } from '@/lib/db/db';
import { event } from '@/lib/db/event-schema';
import { goal, goalTarget } from '@/lib/db/goal-schema';

/** Post the score of each public or group challenge of the user, their friends and the members of their groups, once its 7 days of corrections are over. */
export const postFinalScores = async (userId: string) => {
  const posted = db.select({ id: event.goalId }).from(event).where(eq(event.kind, 'finished'));

  const isTheirs = or(
    eq(goal.userId, userId),
    inArray(goal.userId, friendsOf(userId)),
    inArray(goal.groupId, groupsOf(userId)),
  );

  const isShared = or(eq(goal.visibility, 'public'), isNotNull(goal.groupId));
  const firstEditableEnd = addDays(brusselsDay(new Date()), -7);

  const challenges = await db.query.goal.findMany({
    where: and(
      isTheirs,
      isShared,
      isNull(goal.droppedAt),
      lt(goal.endDate, firstEditableEnd),
      notInArray(goal.id, posted),
    ),
    orderBy: goal.endDate,
    with: { targets: { orderBy: goalTarget.appliesFrom }, entries: true },
  });

  const events = challenges.flatMap(challenge => {
    const score = finalScore(challenge);

    return score
      ? [
          {
            goalId: challenge.id,
            isPublic: challenge.visibility === 'public',
            kind: 'finished' as const,
            period: challenge.endDate && addDays(challenge.endDate, 1),
            done: score.done,
            target: score.total,
          },
        ]
      : [];
  });

  if (events.length > 0) {
    await db.insert(event).values(events).onConflictDoNothing();
  }
};
