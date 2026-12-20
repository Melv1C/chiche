import { expect, type Page } from '@playwright/test';
import { and, eq, inArray } from 'drizzle-orm';

import { badge } from '@/lib/db/badge-schema';
import { event } from '@/lib/db/event-schema';
import { friendship } from '@/lib/db/friend-schema';
import { entry, goal, goalTarget } from '@/lib/db/goal-schema';

import { dayFromNow, goalCard, open, signInAsNewUser, type Database } from './fixtures';
import { feed, test } from './friend-fixtures';
import { insertGroup, join, members } from './group-fixtures';

const today = dayFromNow(0);
const year = Number(today.slice(0, 4));

const reachedEvents = async (db: Database, goalIds: string[]) => {
  const isOfGroup = inArray(event.goalId, goalIds);

  return db.$count(event, and(isOfGroup, eq(event.kind, 'reached')));
};

const setToday = async (page: Page, goalId: string, amount: number) => {
  await open(page, `/objectifs/${goalId}`);

  await page.getByRole('button', { name: 'Modifier : Aujourd’hui' }).click();

  await page.getByLabel('Aujourd’hui (km)').fill(String(amount));

  await page.getByRole('button', { name: 'Enregistrer' }).click();

  await expect(page.getByRole('button', { name: 'Modifier : Aujourd’hui' })).toBeVisible();
};

test('a group shares one total, for a yearly goal only', async ({ page, lea }) => {
  await open(page, '/objectifs/nouveau');

  const shared = page.getByRole('radio', { name: 'Un total commun' });

  await page.getByRole('radio', { name: 'Sur l’année' }).check();

  await expect(shared).toHaveCount(0);

  await page.getByRole('radio', { name: 'En groupe' }).check();

  await expect(page.getByRole('radio', { name: 'Chacun sa progression' })).toBeChecked();

  await page.getByRole('radio', { name: 'Par semaine' }).check();

  await expect(shared).toHaveCount(0);

  await page.getByRole('radio', { name: 'Sur l’année' }).check();

  await shared.check();

  await page.getByLabel('Ta promesse').fill('Vélo');

  await page.getByLabel('Unité').fill('km');

  await page.getByLabel('Objectif', { exact: true }).fill('1000');

  await page.getByRole('button', { name: 'Chiche !' }).click();

  const link = await page.getByLabel('Le lien du groupe').inputValue();

  await expect(page.getByText(`1000 km à nous tous en ${year}`)).toBeVisible();

  await open(lea.page, link);

  await expect(lea.page.getByText(`Vélo : 1000 km à nous tous en ${year}`)).toBeVisible();

  await join(lea.page, link);

  await setToday(lea.page, lea.page.url().split('/').at(-1) ?? '', 5);

  await open(page, '/');

  const card = goalCard(page, 'Vélo');

  await card.getByRole('button', { name: '+1' }).click();

  await expect(card.getByText(`6 sur 1000 km en ${year}, dont 1 de toi`)).toBeVisible();

  await expect(card.getByRole('figure', { name: 'Cosse : 6 sur 1000 km' })).toBeVisible();

  await expect(card.getByText(/fait en/u)).toHaveCount(0);
});

test('the total starts again each year, and keeps what former members added', async ({
  page,
  db,
  signedInUser,
}) => {
  const startDate = `${year - 1}-12-01`;

  const { goalIds } = await insertGroup(db, [signedInUser, 'Zoé', 'Éric'], {
    startDate,
    isShared: true,
  });

  await db
    .insert(goalTarget)
    .values(goalIds.slice(1).map(goalId => ({ goalId, appliesFrom: `${year}-01-01`, target: 10 })));

  await db.insert(entry).values([
    { goalId: goalIds[0], day: startDate, amount: 9 },
    { goalId: goalIds[1], day: today, amount: 3 },
    { goalId: goalIds[2], day: today, amount: 4 },
  ]);

  await db.update(goal).set({ droppedAt: new Date() }).where(eq(goal.id, goalIds[2]));

  await page.reload();

  await page.getByRole('button', { name: 'Garder : Vélo' }).click();

  await expect(
    goalCard(page, 'Vélo').getByText(`7 sur 10 km en ${year}, dont 0 de toi`),
  ).toBeVisible();

  await open(page, `/objectifs/${goalIds[0]}`);

  await expect(
    page.getByRole('region', { name: 'Ton groupe' }).getByText(`7 sur 10 km en ${year}`),
  ).toBeVisible();

  await expect(members(page)).toHaveText([/^Toi0 km/u, /^Zoé3 km/u, /^Anciens membres4 km/u]);

  const sent = await page.request.get(page.url());

  expect(await sent.text()).not.toContain('Éric');
});

test('one event says that the group reached its total, until a correction takes it back', async ({
  page,
  db,
  signedInUser,
  lea,
}) => {
  const { goalIds } = await insertGroup(db, [signedInUser, lea, 'Zoé'], { isShared: true });

  await setToday(page, goalIds[0], 6);

  await setToday(lea.page, goalIds[1], 5);

  await expect(lea.page.getByText('Mission accomplie')).toBeVisible();

  await open(page, '/');

  await expect(
    feed(page).getByText(`Léa a bouclé le total du groupe : Vélo, 10 km à nous tous en ${year}`),
  ).toHaveCount(1);

  await setToday(page, goalIds[0], 4);

  expect(await reachedEvents(db, goalIds)).toBe(0);

  await page.getByRole('button', { name: 'Changer l’objectif' }).click();

  await page.getByLabel('Objectif (km)').fill('9');

  await page.getByRole('button', { name: 'Enregistrer' }).click();

  await expect(page.getByText('Mission accomplie')).toBeVisible();

  expect(await reachedEvents(db, goalIds)).toBe(1);

  const isOfGroup = inArray(badge.goalId, goalIds);

  const halfways = await db.$count(badge, and(isOfGroup, eq(badge.badge, 'a-mi-chemin')));

  expect(halfways).toBe(2);
});

test('entries made at the same time are all counted, and reach the total once', async ({
  page,
  db,
  signedInUser,
  lea,
}) => {
  const { goalIds } = await insertGroup(db, [signedInUser, lea, 'Zoé'], { isShared: true });

  await Promise.all([open(page, '/'), open(lea.page, '/')]);

  await Promise.all(
    [page, lea.page].map(async current => {
      for (let index = 0; index < 6; index += 1) {
        const isSaved = current.waitForResponse(response => response.request().method() === 'POST');

        await goalCard(current, 'Vélo').getByRole('button', { name: '+1' }).click();

        await isSaved;
      }
    }),
  );

  await page.reload();

  await expect(
    goalCard(page, 'Vélo').getByText(`12 sur 10 km en ${year}, dont 6 de toi`),
  ).toBeVisible();

  expect(await reachedEvents(db, goalIds)).toBe(1);
});

test('a friend outside the group sees the total and the share of their friend, and no other name', async ({
  browser,
  db,
  signedInUser,
  lea,
}) => {
  const { goalIds, link } = await insertGroup(db, [lea, 'Zoé'], { isShared: true });

  await db.insert(entry).values([
    { goalId: goalIds[0], day: today, amount: 2 },
    { goalId: goalIds[1], day: today, amount: 3 },
  ]);

  await db.update(goal).set({ visibility: 'public' }).where(eq(goal.id, goalIds[0]));

  const page = await browser.newPage();

  const { id } = await signInAsNewUser(page, db, 'Max');

  await db.insert(friendship).values({ userId: id, friendId: lea.id });

  await open(page, `/amis/${lea.id}`);

  await expect(page.getByText(`5 sur 10 km en ${year}, dont 2 par Léa`)).toBeVisible();

  const sent = await page.request.get(page.url());

  const html = await sent.text();

  for (const secret of ['Zoé', link, goalIds[1], signedInUser.id]) {
    expect(html).not.toContain(secret);
  }

  await page.close();
});

test('members keep the badges they earned when the creator removes them or stops the goal', async ({
  page,
  db,
  signedInUser,
}) => {
  const { goalIds } = await insertGroup(db, [signedInUser, 'Zoé', 'Éric'], { isShared: true });

  await db.insert(entry).values(goalIds.map(goalId => ({ goalId, day: today, amount: 4 })));

  const accomplished = async () => {
    const isOfGroup = inArray(badge.goalId, goalIds);

    return db.$count(badge, and(isOfGroup, eq(badge.badge, 'mission-accomplie')));
  };

  await open(page, `/objectifs/${goalIds[0]}`);

  await page.getByRole('button', { name: 'Retirer Zoé' }).click();

  await page.getByRole('button', { name: 'Oui, retirer' }).click();

  await expect(members(page)).toContainText(['Toi', 'Éric', 'Anciens membres']);

  expect(await accomplished()).toBe(2);

  await page.getByRole('button', { name: 'Changer l’objectif' }).click();

  await page.getByRole('button', { name: 'Arrêter pour tout le monde' }).click();

  await page.getByRole('button', { name: 'Oui, on arrête' }).click();

  await expect(page.getByRole('link', { name: 'Créer mon premier objectif' })).toBeVisible();

  expect(await accomplished()).toBe(3);
});
