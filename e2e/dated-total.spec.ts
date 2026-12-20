import { expect, type Page } from '@playwright/test';
import { and, eq, inArray } from 'drizzle-orm';

import { addMonths } from '@/features/goals/lib/challenge';
import { addDays } from '@/features/goals/lib/season';
import { longDate } from '@/features/goals/lib/target-label';
import { event } from '@/lib/db/event-schema';
import { friendship } from '@/lib/db/friend-schema';
import { entry, goal, goalTarget } from '@/lib/db/goal-schema';

import { dayFromNow, goalCard, open, signInAsNewUser } from './fixtures';
import { feed, test } from './friend-fixtures';
import { insertGroup, join, members } from './group-fixtures';

const today = dayFromNow(0);

const summaryOf = (page: Page) => page.getByRole('region', { name: 'Objectif terminé : Vélo' });

test('a creator chooses the dates of a shared total, which takes no entry before its first day', async ({
  page,
  lea,
}) => {
  await open(page, '/objectifs/nouveau');

  await page.getByRole('radio', { name: 'Sur l’année' }).check();

  await page.getByRole('radio', { name: 'En groupe' }).check();

  await page.getByRole('radio', { name: 'Un total commun' }).check();

  await page.getByRole('radio', { name: 'Entre deux dates' }).check();

  await page.getByLabel('Ta promesse').fill('Vélo');

  await page.getByLabel('Unité').fill('km');

  await page.getByLabel('Objectif', { exact: true }).fill('200');

  const firstDay = page.getByLabel('Premier jour');
  const lastDay = page.getByLabel('Dernier jour');
  const submit = page.getByRole('button', { name: 'Chiche !' });

  await firstDay.fill(dayFromNow(-1));

  await lastDay.fill('');

  await submit.click();

  await expect(page.getByText('Choisis un jour à partir d’aujourd’hui')).toBeVisible();

  await expect(page.getByText('Choisis un jour', { exact: true })).toBeVisible();

  const startDate = dayFromNow(3);

  await firstDay.fill(startDate);

  await lastDay.fill(addDays(startDate, 5));

  await submit.click();

  await expect(page.getByText('Un total dure au moins 7 jours')).toBeVisible();

  await lastDay.fill(addMonths(startDate, 12));

  await submit.click();

  await expect(page.getByText('Un total dure un an au plus')).toBeVisible();

  const endDate = addDays(startDate, 6);

  await lastDay.fill(endDate);

  await submit.click();

  const link = await page.getByLabel('Le lien du groupe').inputValue();

  const label = `200 km à nous tous jusqu’au ${longDate(endDate)}`;

  await expect(page.getByText(label)).toBeVisible();

  await open(lea.page, link);

  await expect(lea.page.getByText(`Vélo : ${label}`)).toBeVisible();

  await expect(lea.page.getByText(`Commence le ${longDate(startDate)}.`)).toBeVisible();

  await join(lea.page, link);

  await open(lea.page, '/');

  const card = goalCard(lea.page, 'Vélo');

  await expect(card.getByText(`Commence le ${longDate(startDate)}`)).toBeVisible();

  await expect(card.getByRole('button')).toHaveCount(0);
});

test('a total crosses the new year, takes a late member and a new target until its last day', async ({
  page,
  db,
  signedInUser,
  lea,
}) => {
  const year = Number(today.slice(0, 4));
  const startDate = `${year - 1}-12-31`;

  const { goalIds, link } = await insertGroup(db, [signedInUser, 'Zoé'], {
    startDate,
    endDate: today,
    isShared: true,
  });

  await db.insert(entry).values({ goalId: goalIds[1], day: startDate, amount: 5 });

  await db
    .insert(goalTarget)
    .values(goalIds.map(goalId => ({ goalId, appliesFrom: today, target: 12 })));

  await join(lea.page, link);

  await expect(members(lea.page)).toHaveText([/^Toi0 km/u, /^Camille0 km/u, /^Zoé5 km/u]);

  await open(page, '/');

  await expect(feed(page).getByText(/^Léa promet : Vélo, 12 km/u)).toBeVisible();

  const card = goalCard(page, 'Vélo');

  await card.getByRole('button', { name: '+1' }).click();

  await expect(
    card.getByText(`6 sur 12 km jusqu’au ${longDate(today)}, dont 1 de toi`),
  ).toBeVisible();

  await expect(page.getByText('À mi-chemin')).toBeVisible();

  await expect(card.getByRole('button', { name: 'Fait' })).toHaveCount(0);

  await expect(page.getByRole('button', { name: 'Garder : Vélo' })).toHaveCount(0);

  await open(page, `/objectifs/${goalIds[0]}`);

  await page.getByRole('button', { name: 'Changer l’objectif' }).click();

  await expect(page.getByText('L’unité et les dates ne changent pas.')).toBeVisible();

  await page.getByLabel('Objectif (km)').fill('6');

  await page.getByRole('button', { name: 'Enregistrer' }).click();

  await expect(page.getByText('Mission accomplie')).toBeVisible();

  await open(lea.page, '/');

  await expect(
    goalCard(lea.page, 'Vélo').getByText(`6 sur 6 km jusqu’au ${longDate(today)}`),
  ).toBeVisible();

  await expect(
    feed(lea.page).getByText(
      `Camille a bouclé le total du groupe : Vélo, 6 km à nous tous jusqu’au ${longDate(today)}`,
    ),
  ).toHaveCount(1);
});

test('each member corrects a finished total from its summary, then closes it for good', async ({
  page,
  db,
  signedInUser,
  lea,
}) => {
  const startDate = dayFromNow(-7);
  const endDate = dayFromNow(-1);

  const { goalIds } = await insertGroup(db, [signedInUser, lea, 'Zoé'], {
    startDate,
    endDate,
    isShared: true,
  });

  await db.insert(entry).values([
    { goalId: goalIds[1], day: startDate, amount: 4 },
    { goalId: goalIds[2], day: endDate, amount: 3 },
  ]);

  await db.update(goal).set({ droppedAt: new Date() }).where(eq(goal.id, goalIds[2]));

  await page.reload();

  const summary = summaryOf(page);

  await expect(summary.getByText('7 sur 10 km')).toBeVisible();

  await expect(summary.getByText('Presque. Chacun comptait sur les autres')).toBeVisible();

  await expect(summary.getByRole('listitem')).toHaveText([
    'Toi : 0 km',
    'Léa : 4 km',
    'Anciens membres : 3 km',
  ]);

  await summary.getByRole('link', { name: 'Corriger un oubli' }).click();

  await expect(page.getByLabel('Le lien du groupe')).toHaveCount(0);

  await expect(members(page)).toHaveText([/^Toi0 km/u, /^Léa4 km/u, /^Anciens membres3 km/u]);

  await page.getByRole('button', { name: 'Changer l’objectif' }).click();

  await expect(page.getByLabel('Ta promesse')).toBeVisible();

  await expect(page.getByLabel('Objectif (km)')).toHaveCount(0);

  const lastDay = page.getByRole('listitem').first();

  await lastDay.getByRole('button', { name: 'Modifier' }).click();

  await lastDay.getByRole('spinbutton').fill('3');

  await lastDay.getByRole('button', { name: 'Enregistrer' }).click();

  const announcement = page.getByRole('region', { name: 'Nouveaux badges' });

  await expect(announcement.getByText('Mission accomplie')).toBeVisible();

  await expect(announcement.getByText('Défi relevé')).toHaveCount(0);

  await open(page, '/');

  await expect(summary.getByText('10 sur 10 km')).toBeVisible();

  await summary.getByRole('button', { name: 'Fermer' }).click();

  await expect(summary).toHaveCount(0);

  await page.reload();

  await expect(summary).toHaveCount(0);

  await open(lea.page, '/');

  await expect(summaryOf(lea.page).getByText('10 sur 10 km')).toBeVisible();

  await expect(feed(lea.page).getByText('a fini')).toHaveCount(0);
});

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

  await Promise.all([page, lea.page, maxPage].map(async reader => open(reader, '/')));

  await Promise.all([page, lea.page, maxPage].map(async reader => reader.reload()));

  const text = 'a fini : Vélo, 12 sur 20 km à nous tous';

  for (const reader of [page, lea.page]) {
    await expect(feed(reader).getByText(`Ton groupe ${text}`)).toHaveCount(1);

    await expect(feed(reader).getByText(text)).toHaveCount(1);

    await expect(summaryOf(reader).getByRole('listitem')).toHaveCount(3);

    await expect(summaryOf(reader).getByRole('link')).toHaveCount(0);
  }

  await expect(feed(maxPage).getByText(`Léa ${text}`)).toHaveCount(1);

  const isFinal = and(inArray(event.goalId, goalIds), eq(event.kind, 'finished'));

  expect(await db.$count(event, isFinal)).toBe(1);

  await maxPage.close();
});
