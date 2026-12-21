import { redirect } from '@tanstack/react-router';
import { createServerFn } from '@tanstack/react-start';
import { and, eq, lte } from 'drizzle-orm';

import { brusselsDay } from '@/features/goals/lib/season';
import { countsIn, lastDayOf, monthSummary, pastMonth } from '@/features/wrapped/lib/summary';
import { requireUser } from '@/lib/auth/require-user';
import { db } from '@/lib/db/db';
import { goal, goalTarget } from '@/lib/db/goal-schema';
import { closedWrapped } from '@/lib/db/wrapped-schema';
import { WrappedMonthSchema } from '@/schemas/wrapped';

const findGoals = async (userId: string, month: string) => {
  const lastDay = lastDayOf(month);

  return db.query.goal.findMany({
    where: and(eq(goal.userId, userId), lte(goal.startDate, lastDay)),
    orderBy: goal.createdAt,
    with: { targets: { orderBy: goalTarget.appliesFrom }, entries: true },
  });
};

/**
 * The signed-in user's wrapped of the past month: the one to share, from their public goals only, and the complete one, only with a private goal.
 * Without any, back to the home page.
 */
export const fetchWrapped = createServerFn({ method: 'GET' }).handler(async () => {
  const { id: userId, name } = await requireUser();

  const month = pastMonth(brusselsDay(new Date()));

  const goals = await findGoals(userId, month);

  const wrappedOf = (counted: typeof goals) => {
    const summary = monthSummary(counted, month);

    return summary && { name, month, ...summary };
  };

  const hasPrivate = goals.some(
    counted => counted.visibility === 'private' && countsIn(counted, month),
  );

  const toShare = wrappedOf(goals.filter(({ visibility }) => visibility === 'public'));
  const complete = hasPrivate ? wrappedOf(goals) : null;

  if (!toShare && !complete) {
    throw redirect({ to: '/' });
  }

  return { month, toShare, complete };
});

/** The past month and its active days, for the card of the home page. Null without a goal, or once the user closed the card. */
export const fetchWrappedCard = createServerFn({ method: 'GET' }).handler(async () => {
  const { id: userId } = await requireUser();

  const month = pastMonth(brusselsDay(new Date()));

  const [closed] = await db.select().from(closedWrapped).where(eq(closedWrapped.userId, userId));

  const summary =
    closed?.month === month ? null : monthSummary(await findGoals(userId, month), month);

  return summary && { month, active: summary.active };
});

/** Close the card of the past month for good, on every device. */
export const closeWrappedCard = createServerFn({ method: 'POST' })
  .validator(WrappedMonthSchema)
  .handler(async ({ data: { month } }) => {
    const { id: userId } = await requireUser();

    if (month !== pastMonth(brusselsDay(new Date()))) {
      throw new Error('This wrapped is not the one of the past month');
    }

    await db
      .insert(closedWrapped)
      .values({ userId, month })
      .onConflictDoUpdate({ target: closedWrapped.userId, set: { month } });
  });
