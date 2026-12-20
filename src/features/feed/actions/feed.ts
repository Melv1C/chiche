import { createServerFn } from '@tanstack/react-start';
import { and, desc, eq, isNotNull, isNull, lt, notExists, or, sql } from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';

import { eventText } from '@/features/feed/lib/event-text';
import { requireUser } from '@/lib/auth/require-user';
import { db } from '@/lib/db/db';
import { event } from '@/lib/db/event-schema';
import { friendship } from '@/lib/db/friend-schema';
import { goal } from '@/lib/db/goal-schema';
import { user } from '@/lib/db/schema';
import { FeedSchema } from '@/schemas/feed';

const PAGE_SIZE = 10;

/** What the signed-in user's friends did on goals they may see, newest first, older than `before` if given. */
export const fetchFeed = createServerFn({ method: 'GET' })
  .validator(FeedSchema)
  .handler(async ({ data: { before } }) => {
    const { id: userId } = await requireUser();

    const otherGoal = alias(goal, 'other_goal');

    const isHidden = or(eq(otherGoal.visibility, 'private'), isNotNull(otherGoal.droppedAt));

    const hiddenGoals = db
      .select()
      .from(otherGoal)
      .where(and(eq(otherGoal.id, sql`any(${event.otherGoalIds})`), isHidden));

    const rows = await db
      .select({ event, goal, name: user.name })
      .from(event)
      .innerJoin(goal, eq(goal.id, event.goalId))
      .innerJoin(friendship, eq(friendship.friendId, goal.userId))
      .innerJoin(user, eq(user.id, goal.userId))
      .where(
        and(
          eq(friendship.userId, userId),
          eq(goal.visibility, 'public'),
          isNull(goal.droppedAt),
          notExists(hiddenGoals),
          before === undefined ? undefined : lt(event.id, before),
        ),
      )
      .orderBy(desc(event.id))
      .limit(PAGE_SIZE + 1);

    const friends = await db.$count(friendship, eq(friendship.userId, userId));

    return {
      hasFriends: friends > 0,
      hasOlder: rows.length > PAGE_SIZE,
      events: rows.slice(0, PAGE_SIZE).map(row => ({
        id: row.event.id,
        name: row.name,
        text: eventText({ ...row.goal, ...row.event }),
        createdAt: row.event.createdAt,
      })),
    };
  });
