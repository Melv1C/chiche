import '@tanstack/react-start/server-only';
import { and, eq, inArray, isNull, lt, notInArray, or } from 'drizzle-orm';

import { finalScore } from '@/features/goals/lib/finished-challenge';
import { addDays, brusselsDay } from '@/features/goals/lib/season';
import { db } from '@/lib/db/db';
import { event } from '@/lib/db/event-schema';
import { friendship } from '@/lib/db/friend-schema';
import { goal, goalTarget } from '@/lib/db/goal-schema';

/** Post the score of each public challenge of the user and their friends, once its 7 days of corrections are over. */
export const postFinalScores = async (userId: string) => {
  const friends = db
    .select({ id: friendship.friendId })
    .from(friendship)
    .where(eq(friendship.userId, userId));

  const posted = db.select({ id: event.goalId }).from(event).where(eq(event.kind, 'finished'));

  const isTheirs = or(eq(goal.userId, userId), inArray(goal.userId, friends));
  const firstEditableEnd = addDays(brusselsDay(new Date()), -7);

  const challenges = await db.query.goal.findMany({
    where: and(
      isTheirs,
      eq(goal.visibility, 'public'),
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
