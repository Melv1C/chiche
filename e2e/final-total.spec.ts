import { expect, type Page } from '@playwright/test';
import { and, eq, inArray } from 'drizzle-orm';

import { event } from '@/lib/db/event-schema';
import { friendship } from '@/lib/db/friend-schema';
import { entry, goal, goalTarget } from '@/lib/db/goal-schema';

import { dayFromNow, open, signInAsNewUser } from './fixtures';
import { feed, test } from './friend-fixtures';
import { insertGroup } from './group-fixtures';

const summaryOf = (page: Page) => page.getByRole('region', { name: 'Objectif terminé : Vélo' });

test('the final total appears once in the feed after the corrections, for the group and the friends of a public goal', async ({
  browser,
  page,
  db,
  signedInUser,
  lea,
}) => {
  const startDate = dayFromNow(-14);
  const endDate = dayFromNow(-8);

  const { goalIds } = await insertGroup(db, [signedInUser, lea, 'Zoé'], {
    startDate,
    endDate,
    isShared: true,
  });

  await db
    .insert(goalTarget)
    .values(goalIds.map(goalId => ({ goalId, appliesFrom: endDate, target: 20 })));

  await db.insert(entry).values(goalIds.map(goalId => ({ goalId, day: startDate, amount: 4 })));

  await db.update(goal).set({ visibility: 'public' }).where(eq(goal.id, goalIds[1]));

  const maxPage = await browser.newPage();

  const { id } = await signInAsNewUser(maxPage, db, 'Max');

  await db.insert(friendship).values({ userId: id, friendId: lea.id });

  await Promise.all([page, lea.page, maxPage].map(async reader => open(reader, '/amis')));

  await Promise.all([page, lea.page, maxPage].map(async reader => reader.reload()));

  const text = 'a fini : Vélo, 12 sur 20 km à nous tous';

  for (const reader of [page, lea.page]) {
    await expect(feed(reader).getByText(`Ton groupe ${text}`)).toHaveCount(1);

    await expect(feed(reader).getByText(text)).toHaveCount(1);

    await open(reader, '/');

    await expect(summaryOf(reader).getByRole('listitem')).toHaveCount(3);

    await expect(summaryOf(reader).getByRole('link')).toHaveCount(0);
  }

  await expect(feed(maxPage).getByText(`Léa ${text}`)).toHaveCount(1);

  const isFinal = and(inArray(event.goalId, goalIds), eq(event.kind, 'finished'));

  expect(await db.$count(event, isFinal)).toBe(1);

  await maxPage.close();
});
