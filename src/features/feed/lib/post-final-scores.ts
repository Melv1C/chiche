import '@tanstack/react-start/server-only';
import {
  and,
  desc,
  eq,
  inArray,
  isNotNull,
  isNull,
  lt,
  ne,
  notInArray,
  or,
  type SQL,
} from 'drizzle-orm';

import { friendsOf } from '@/features/friends/lib/friends-of';
import { finalScore } from '@/features/goals/lib/finished-challenge';
import { currentProgress } from '@/features/goals/lib/progress';
import { addDays, brusselsDay } from '@/features/goals/lib/season';
import { withGroupEntries } from '@/features/groups/lib/group-entries';
import { groupsOf } from '@/features/groups/lib/members';
import { db } from '@/lib/db/db';
import { event } from '@/lib/db/event-schema';
import { goal, goalTarget } from '@/lib/db/goal-schema';

const finalTotals = async (isTheirs: SQL | undefined, firstEditableEnd: string) => {
  const groupIds = db
    .select({ id: goal.groupId })
    .from(goal)
    .where(
      and(
        isTheirs,
        isNull(goal.droppedAt),
        eq(goal.rhythm, 'yearly'),
        lt(goal.endDate, firstEditableEnd),
      ),
    );

  const posted = db
    .select({ id: goal.groupId })
    .from(event)
    .innerJoin(goal, eq(goal.id, event.goalId))
    .where(and(eq(event.kind, 'finished'), isNotNull(goal.groupId)));

  const goals = await db.query.goal.findMany({
    where: and(
      inArray(goal.groupId, groupIds),
      notInArray(goal.groupId, posted),
      isNull(goal.droppedAt),
    ),
    orderBy: [desc(goal.visibility), goal.createdAt],
    with: { targets: { orderBy: goalTarget.appliesFrom }, entries: true },
  });

  const posters = [...Map.groupBy(goals, ({ groupId }) => groupId).values()].map(
    ([first]) => first,
  );

  const totals = await withGroupEntries(posters);

  return totals.map(total => ({
    goal: total,
    final: currentProgress(total, total.endDate ?? ''),
  }));
};

/** Post the score of each public or group challenge of the user, their friends and the members of their groups, once its 7 days of corrections are over, and the final total of each group that shares one between two dates. */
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
      ne(goal.rhythm, 'yearly'),
      lt(goal.endDate, firstEditableEnd),
      notInArray(goal.id, posted),
    ),
    orderBy: goal.endDate,
    with: { targets: { orderBy: goalTarget.appliesFrom }, entries: true },
  });

  const scores = challenges.flatMap(challenge => {
    const score = finalScore(challenge);

    return score ? [{ goal: challenge, final: { amount: score.done, target: score.total } }] : [];
  });

  const totals = await finalTotals(isTheirs, firstEditableEnd);

  const events = [...scores, ...totals].map(({ goal: { id, visibility, endDate }, final }) => ({
    goalId: id,
    isPublic: visibility === 'public',
    kind: 'finished' as const,
    period: endDate && addDays(endDate, 1),
    done: final.amount,
    target: final.target,
  }));

  if (events.length > 0) {
    await db.insert(event).values(events).onConflictDoNothing();
  }
};
