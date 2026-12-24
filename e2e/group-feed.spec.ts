import { expect, type Page } from '@playwright/test';
import { and, eq, isNotNull } from 'drizzle-orm';

import { entry, goal } from '@/lib/db/goal-schema';

import { dayFromNow, open, openGoal, progress, signInAsNewUser } from './fixtures';
import { feed, insertGoal, test as base } from './friend-fixtures';
import { insertGroup, join } from './group-fixtures';

const test = base.extend<{ zoe: { id: string; page: Page; goalId: string }; link: string }>({
  link: async ({ page, db }, provide) => {
    const { link } = await insertGroup(db, ['Éric']);

    await join(page, link);

    await provide(link);
  },
  zoe: async ({ browser, db, link }, provide) => {
    const page = await browser.newPage();

    const { id } = await signInAsNewUser(page, db, 'Zoé');

    await join(page, link);

    await provide({ id, page, goalId: page.url().split('/').at(-1) ?? '' });

    await page.close();
  },
});

const add = async (page: Page, times: number) => {
  await open(page, '/');

  await openGoal(page, 'Pompes');

  for (let index = 0; index < times; index += 1) {
    const isSaved = page.waitForResponse(response => response.request().method() === 'POST');

    await progress(page).getByRole('button', { name: '+1' }).click();

    await isSaved;
  }
};

const isGroupGoalOf = (userId: string) => and(eq(goal.userId, userId), isNotNull(goal.groupId));

test('members see and react to each other’s events on a private group goal, until one leaves', async ({
  page,
  db,
  zoe,
}) => {
  await add(zoe.page, 2);

  await open(page, '/amis');

  await expect(feed(page).getByRole('listitem')).toContainText([
    'Zoé a atteint son objectif : Pompes, 2 pompes par jour',
    'Zoé a débloqué le badge « C’est un début »',
    'Zoé a débloqué le badge « Chiche ! »',
    'Zoé promet : Pompes, 2 pompes par jour',
  ]);

  const clap = feed(page).getByRole('button', { name: '👏' }).first();

  const isSaved = page.waitForResponse(response => response.request().method() === 'POST');

  await clap.click();

  await isSaved;

  await open(zoe.page, '/amis');

  await expect(
    zoe.page.getByRole('region', { name: 'Ils ont réagi' }).getByRole('listitem'),
  ).toContainText(['👏 Camille']);

  await expect(feed(zoe.page).getByText('Camille promet : Pompes')).toBeVisible();

  await db.update(goal).set({ droppedAt: new Date() }).where(eq(goal.id, zoe.goalId));

  await page.reload();

  await expect(page.getByRole('heading', { name: 'Tes amis' })).toBeVisible();

  await expect(feed(page)).toHaveCount(0);

  await zoe.page.reload();

  await expect(zoe.page.getByRole('heading', { name: 'Tes amis' })).toBeVisible();

  await expect(feed(zoe.page)).toHaveCount(0);
});

test('a friend outside the group never sees what happened while the goal was private', async ({
  page,
  db,
  signedInUser,
  lea,
  link,
}) => {
  await add(page, 2);

  await db.update(goal).set({ visibility: 'public' }).where(isGroupGoalOf(signedInUser.id));

  await open(lea.page, '/amis');

  await expect(feed(lea.page).getByText('Rien à signaler')).toBeVisible();

  const sent = await lea.page.request.get('/amis');

  expect(await sent.text()).not.toContain('Pompes');

  await join(lea.page, link);

  await open(lea.page, '/amis');

  await expect(feed(lea.page).getByText('Camille promet : Pompes')).toHaveCount(1);

  await db.update(goal).set({ visibility: 'public' }).where(isGroupGoalOf(lea.id));

  await add(lea.page, 2);

  await open(page, '/amis');

  await expect(feed(page).getByText('Léa a atteint son objectif : Pompes')).toHaveCount(1);
});

test('the group sees a badge its goal earned alone, never one earned with other goals', async ({
  page,
  db,
  zoe,
}) => {
  const values = { userId: zoe.id, visibility: 'public' } as const;

  const soloIds = [
    await insertGoal(db, { ...values, title: 'Lire' }),
    await insertGoal(db, { ...values, title: 'Écrire' }),
  ];

  await db.insert(entry).values(
    [zoe.goalId, ...soloIds].map((goalId, index) => ({
      goalId,
      day: dayFromNow(0),
      amount: index === 0 ? 3 : 2,
    })),
  );

  await add(zoe.page, 1);

  await expect(zoe.page.getByText('Rien à te reprocher')).toBeVisible();

  await open(page, '/amis');

  await expect(feed(page).getByText('Zoé a débloqué un badge secret')).toHaveCount(1);

  const sent = await page.request.get('/amis');

  const html = await sent.text();

  for (const secret of ['pas un buffet', 'Rien à te reprocher', 'Lire', 'Écrire', zoe.id]) {
    expect(html).not.toContain(secret);
  }
});
