import { createServerFn } from '@tanstack/react-start';
import {
  and,
  count,
  desc,
  eq,
  inArray,
  isNotNull,
  isNull,
  lt,
  max,
  ne,
  notExists,
  or,
  sql,
  type SQL,
} from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';

import { eventText, ownEventText } from '@/features/feed/lib/event-text';
import { postFinalScores } from '@/features/feed/lib/post-final-scores';
import { friendsOf } from '@/features/friends/lib/friends-of';
import { groupsOf } from '@/features/groups/lib/members';
import { requireUser } from '@/lib/auth/require-user';
import { db } from '@/lib/db/db';
import { event, reaction } from '@/lib/db/event-schema';
import { friendship } from '@/lib/db/friend-schema';
import { goal } from '@/lib/db/goal-schema';
import { goalGroup } from '@/lib/db/group-schema';
import { user } from '@/lib/db/schema';
import { EMOJIS, FeedSchema, ReactionSchema } from '@/schemas/feed';

const PAGE_SIZE = 10;

const visibleEvents = (userId: string, condition?: SQL) => {
  const otherGoal = alias(goal, 'other_goal');

  const isHidden = or(eq(otherGoal.visibility, 'private'), isNotNull(otherGoal.droppedAt));

  const hiddenGoals = db
    .select()
    .from(otherGoal)
    .where(and(eq(otherGoal.id, sql`any(${event.otherGoalIds})`), isHidden));

  const isForFriends = and(
    inArray(goal.userId, friendsOf(userId)),
    event.isPublic,
    eq(goal.visibility, 'public'),
    notExists(hiddenGoals),
  );

  const isInGroup = inArray(goal.groupId, groupsOf(userId));
  const isFinalTotal = and(eq(event.kind, 'finished'), eq(goalGroup.isShared, true));

  const isForGroup = and(
    isInGroup,
    or(ne(goal.userId, userId), isFinalTotal),
    sql`${event.goalId} = all(${event.otherGoalIds})`,
  );

  return db
    .select({
      event,
      goal,
      isShared: goalGroup.isShared,
      name: sql<string>`case when ${and(isInGroup, isFinalTotal)} then 'Ton groupe' else ${user.name} end`,
    })
    .from(event)
    .innerJoin(goal, eq(goal.id, event.goalId))
    .innerJoin(user, eq(user.id, goal.userId))
    .leftJoin(goalGroup, eq(goalGroup.id, goal.groupId))
    .where(and(or(isForFriends, isForGroup), isNull(goal.droppedAt), condition))
    .orderBy(desc(event.id));
};

/** What the signed-in user's friends and the members of their groups did on goals they may see, and the final totals of those groups, newest first, older than `before` if given. */
export const fetchFeed = createServerFn({ method: 'GET' })
  .validator(FeedSchema)
  .handler(async ({ data: { before } }) => {
    const { id: userId } = await requireUser();

    await postFinalScores(userId);

    const rows = await visibleEvents(
      userId,
      before === undefined ? undefined : lt(event.id, before),
    ).limit(PAGE_SIZE + 1);

    const page = rows.slice(0, PAGE_SIZE);

    const reactions = await db
      .select({
        eventId: reaction.eventId,
        emoji: reaction.emoji,
        count: count(),
        isMine: sql<boolean>`bool_or(${reaction.userId} = ${userId})`,
      })
      .from(reaction)
      .where(
        inArray(
          reaction.eventId,
          page.map(row => row.event.id),
        ),
      )
      .groupBy(reaction.eventId, reaction.emoji);

    const friends = await db.$count(friendship, eq(friendship.userId, userId));

    return {
      hasFriends: friends > 0,
      hasOlder: rows.length > PAGE_SIZE,
      events: page.map(row => ({
        id: row.event.id,
        name: row.name,
        text: eventText({ ...row.goal, ...row.event, isShared: row.isShared }),
        createdAt: row.event.createdAt,
        reactions: EMOJIS.map(emoji => {
          const found = reactions.find(
            item => item.eventId === row.event.id && item.emoji === emoji,
          );

          return { emoji, count: found?.count ?? 0, isMine: found?.isMine ?? false };
        }),
      })),
    };
  });

/** Add or remove the signed-in user's reaction to an event they may see. */
export const setReaction = createServerFn({ method: 'POST' })
  .validator(ReactionSchema)
  .handler(async ({ data: { eventId, emoji, isOn } }) => {
    const { id: userId } = await requireUser();

    const visible = await visibleEvents(userId, eq(event.id, eventId));

    if (visible.length === 0) {
      throw new Error('Event not found');
    }

    const mine = and(
      eq(reaction.eventId, eventId),
      eq(reaction.userId, userId),
      eq(reaction.emoji, emoji),
    );

    await (isOn
      ? db.insert(reaction).values({ eventId, userId, emoji }).onConflictDoNothing()
      : db.delete(reaction).where(mine));
  });

/** The signed-in user's events that friends and members of the goal's group reacted to, the latest reaction first. */
export const fetchReceivedReactions = createServerFn({ method: 'GET' }).handler(async () => {
  const { id: userId } = await requireUser();

  const isByFriend = inArray(reaction.userId, friendsOf(userId));
  const isByMember = inArray(goal.groupId, groupsOf(reaction.userId));

  const rows = await db
    .select({
      event,
      goal,
      isShared: goalGroup.isShared,
      reactions: sql<
        { emoji: string; name: string }[]
      >`json_agg(json_build_object('emoji', ${reaction.emoji}, 'name', ${user.name}) order by ${reaction.createdAt})`,
    })
    .from(event)
    .innerJoin(goal, eq(goal.id, event.goalId))
    .innerJoin(reaction, eq(reaction.eventId, event.id))
    .innerJoin(user, eq(user.id, reaction.userId))
    .leftJoin(goalGroup, eq(goalGroup.id, goal.groupId))
    .where(
      and(
        eq(goal.userId, userId),
        ne(reaction.userId, userId),
        isNull(goal.droppedAt),
        or(isByFriend, isByMember),
      ),
    )
    .groupBy(event.id, goal.id, goalGroup.id)
    .orderBy(desc(max(reaction.createdAt)))
    .limit(PAGE_SIZE);

  return rows.map(row => ({
    id: row.event.id,
    text: ownEventText({ ...row.goal, ...row.event, isShared: row.isShared }),
    reactions: EMOJIS.map(emoji => ({
      emoji,
      names: row.reactions.filter(item => item.emoji === emoji).map(item => item.name),
    })).filter(({ names }) => names.length > 0),
  }));
});
