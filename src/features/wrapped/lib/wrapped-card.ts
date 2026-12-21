import '@tanstack/react-start/server-only';
import { and, eq, lte } from 'drizzle-orm';

import { db } from '@/lib/db/db';
import { goal, goalTarget } from '@/lib/db/goal-schema';
import { closedWrapped } from '@/lib/db/wrapped-schema';

import { lastDayOf, monthSummary, pastMonth } from './summary';

/** The user's goals started by the end of `month`, with what its summary needs. */
export const findGoals = async (userId: string, month: string) => {
  const lastDay = lastDayOf(month);

  return db.query.goal.findMany({
    where: and(eq(goal.userId, userId), lte(goal.startDate, lastDay)),
    orderBy: goal.createdAt,
    with: { targets: { orderBy: goalTarget.appliesFrom }, entries: true },
  });
};

/** The month before `today` and its active or held days. Null without a goal, or once the user closed the card. */
export const findWrappedCard = async (userId: string, today: string) => {
  const month = pastMonth(today);

  const [closed] = await db.select().from(closedWrapped).where(eq(closedWrapped.userId, userId));

  const summary =
    closed?.month === month ? null : monthSummary(await findGoals(userId, month), month);

  return summary && { month, days: summary.days };
};
