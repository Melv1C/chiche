import '@tanstack/react-start/server-only';
import { and, eq, inArray } from 'drizzle-orm';

import { db } from '@/lib/db/db';
import { entry, goal } from '@/lib/db/goal-schema';
import { goalGroup } from '@/lib/db/group-schema';

/** Give each goal that shares one total the entries of every goal of its group, those of former members included. Never send them to a client. */
export const withGroupEntries = async <T extends { groupId: string | null }>(
  goals: T[],
  tx: Pick<typeof db, 'select'> = db,
) => {
  const ids = goals.flatMap(({ groupId }) => groupId ?? []);

  const rows = await tx
    .select({ groupId: goalGroup.id, entry })
    .from(goalGroup)
    .leftJoin(goal, eq(goal.groupId, goalGroup.id))
    .leftJoin(entry, eq(entry.goalId, goal.id))
    .where(and(inArray(goalGroup.id, ids), eq(goalGroup.isShared, true)));

  const groups = Map.groupBy(rows, ({ groupId }) => groupId);

  return goals.map(item =>
    Object.assign(item, {
      groupEntries: groups.get(item.groupId ?? '')?.flatMap(row => row.entry ?? []),
    }),
  );
};
