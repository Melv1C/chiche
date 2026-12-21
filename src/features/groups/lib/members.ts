import '@tanstack/react-start/server-only';
import { and, eq, inArray, isNull, type AnyColumn, type SQL } from 'drizzle-orm';

import { challengeScore, currentChallenge } from '@/features/goals/lib/challenge';
import { editableDays, isRunning, waitsForChoice } from '@/features/goals/lib/goal-season';
import { currentProgress, currentStreak } from '@/features/goals/lib/progress';
import { brusselsDay, seasonOn } from '@/features/goals/lib/season';
import { currentShare } from '@/features/goals/lib/share';
import { isOnTrack, shownTarget } from '@/features/goals/lib/target';
import { db } from '@/lib/db/db';
import { goal, goalTarget } from '@/lib/db/goal-schema';
import { goalGroup } from '@/lib/db/group-schema';
import { env } from '@/lib/env/env';

import { withGroupEntries } from './group-entries';

const MAX_MEMBERS = 20;

type Database = Pick<typeof db, 'query'>;

/** A subquery of the ids of the groups a user is in. */
export const groupsOf = (userId: string | AnyColumn) =>
  db
    .select({ groupId: goal.groupId })
    .from(goal)
    .where(and(eq(goal.userId, userId), isNull(goal.droppedAt)));

/** The members of the groups that match `filter`, in the order they joined: the first one of a group is its creator. Those of a goal with an end date stay until its corrections are over. */
export const findMembers = async (filter: SQL, today: string, tx: Database = db) => {
  const goals = await tx.query.goal.findMany({
    where: and(filter, isNull(goal.droppedAt)),
    orderBy: goal.createdAt,
    with: {
      user: { columns: { name: true } },
      group: { columns: { isShared: true } },
      targets: { orderBy: goalTarget.appliesFrom },
      entries: true,
    },
  });

  return goals.filter(
    item =>
      isRunning(item, today) || waitsForChoice(item, today) || editableDays(item, today).length > 0,
  );
};

/** What a new member of a group gets, its `targets` never to be sent, and whether the user may join: not twice, nor once the goal is over or the group full. */
export const groupToJoin = async (groupId: string, userId: string | undefined, tx?: Database) => {
  const today = brusselsDay(new Date());

  const members = await findMembers(eq(goal.groupId, groupId), today, tx);

  const mine = members.find(item => item.userId === userId);

  if (mine) {
    return { status: 'member' as const, goalId: mine.id };
  }

  const model = members.find(item => isRunning(item, today));

  if (!model) {
    return { status: 'over' as const };
  }

  if (members.length >= MAX_MEMBERS) {
    return { status: 'full' as const };
  }

  const { title, unit, rhythm, direction, endDate } = model;
  const startDate = model.startDate > today ? model.startDate : today;

  return {
    status: 'open' as const,
    creator: members[0].user.name,
    startDate,
    season: seasonOn(startDate, today),
    endDate,
    hasStarted: model.startDate <= today,
    target: shownTarget(model, today),
    targets: model.targets.map(({ appliesFrom, target }) => ({ appliesFrom, target })),
    title,
    unit,
    rhythm,
    direction,
    isShared: model.group?.isShared,
  };
};

const scoreOf = (item: Parameters<typeof currentChallenge>[0], today: string) => {
  const challenge = currentChallenge(item, today);

  return challenge && challengeScore(challenge);
};

/** The group's link and its members with their progress, or whether they have not chosen yet in January: the user first, then the others by first name. Of a shared total, the progress of a member is their share, and `total` also counts what former members added. */
export const fetchGroup = async (groupId: string, userId: string, today: string) => {
  const [{ code }] = await db
    .select({ code: goalGroup.code })
    .from(goalGroup)
    .where(eq(goalGroup.id, groupId));

  const found = await findMembers(eq(goal.groupId, groupId), today);

  const members = await withGroupEntries(found);

  const shares = members.map(item => currentShare(item, today) ?? 0);
  const total = members[0]?.groupEntries ? currentProgress(members[0], today).amount : null;

  return {
    total,
    formerShare: (total ?? 0) - shares.reduce((sum, share) => sum + share, 0),
    isCreator: members[0]?.userId === userId,
    link: new URL(`/invitation/${code}`, env.BASE_URL).href,
    members: members
      .map(item => ({
        id: item.id,
        name: item.user.name,
        isMe: item.userId === userId,
        isUndecided: waitsForChoice(item, today),
        progress: {
          amount: currentShare(item, today) ?? currentProgress(item, today).amount,
          target: shownTarget(item, today),
        },
        streak: currentStreak(item, today)?.streak ?? 0,
        score: scoreOf(item, today),
      }))
      .toSorted((a, b) => Number(b.isMe) - Number(a.isMe) || a.name.localeCompare(b.name, 'fr')),
  };
};

/** For each group goal of the user where each member has their own progress, by its id: how many others are in the group, and how many reached their target or are not over their limit. */
export const countOthers = async (userId: string, today: string) => {
  const members = await findMembers(inArray(goal.groupId, groupsOf(userId)), today);

  const running = members.filter(item => item.group?.isShared !== true && isRunning(item, today));

  return new Map(
    running
      .filter(item => item.userId === userId)
      .map(({ id, groupId }) => {
        const others = running.filter(item => item.groupId === groupId && item.id !== id);

        return [
          id,
          {
            count: others.length,
            done: others.filter(({ direction, ...item }) =>
              isOnTrack({ direction, ...currentProgress(item, today) }),
            ).length,
          },
        ];
      }),
  );
};
