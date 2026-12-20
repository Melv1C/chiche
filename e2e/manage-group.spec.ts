import { expect, type Page } from '@playwright/test';
import { eq } from 'drizzle-orm';

import { entry, goal, goalTarget } from '@/lib/db/goal-schema';

import { dayFromNow, goalCard, open, type Database } from './fixtures';
import { feed, test } from './friend-fixtures';
import { insertGroup, join, members } from './group-fixtures';

const openSettings = async (page: Page, goalId: string) => {
  await open(page, `/objectifs/${goalId}`);

  await page.getByRole('button', { name: 'Changer l’objectif' }).click();
};

const cookiesOf = async (page: Page) => {
  const cookies = await page.context().cookies();

  return cookies.map(({ name, value }) => `${name}=${value}`).join('; ');
};

const targetsOf = async (db: Database, goalId: string) =>
  db
    .select({ appliesFrom: goalTarget.appliesFrom, target: goalTarget.target })
    .from(goalTarget)
    .where(eq(goalTarget.goalId, goalId))
    .orderBy(goalTarget.appliesFrom);

test('the creator changes the title and the target for every member, and the past stays', async ({
  page,
  db,
  signedInUser,
  lea,
}) => {
  const startDate = dayFromNow(-1);

  const { goalIds } = await insertGroup(db, [signedInUser, lea, 'Zoé'], { startDate });

  await db.insert(entry).values({ goalId: goalIds[1], day: startDate, amount: 2 });

  await openSettings(page, goalIds[0]);

  await page.getByLabel('Ta promesse').fill('Abdos');

  await page.getByLabel('Objectif (pompes)').fill('5');

  await page.getByRole('button', { name: 'Enregistrer' }).click();

  await expect(members(page)).toContainText([
    'Toi0 sur 5 pompes',
    'Léa0 sur 5 pompes',
    'Zoé0 sur 5 pompes',
  ]);

  await open(lea.page, '/');

  await expect(goalCard(lea.page, 'Abdos').getByText('0 sur 5 pompes')).toBeVisible();

  await expect(goalCard(lea.page, 'Abdos').getByText('1 jour de suite')).toBeVisible();

  await expect(feed(lea.page).getByText(/passe de 2 à 5/u)).toHaveCount(1);

  await openSettings(lea.page, goalIds[1]);

  await expect(lea.page.getByRole('radio', { name: 'Mes amis aussi' })).toBeVisible();

  await expect(lea.page.getByLabel('Ta promesse')).toHaveCount(0);

  await expect(
    lea.page.getByRole('button', { name: /^Retirer|^Changer le lien|^Arrêter/u }),
  ).toHaveCount(0);
});

test('the next member takes over when the creator leaves', async ({
  page,
  db,
  signedInUser,
  lea,
}) => {
  const { goalIds } = await insertGroup(db, [signedInUser, lea, 'Zoé']);

  await openSettings(page, goalIds[0]);

  await page.getByRole('button', { name: 'Quitter le groupe' }).click();

  await page.getByRole('button', { name: 'Oui, j’abandonne' }).click();

  await expect(page.getByRole('link', { name: 'Créer mon premier objectif' })).toBeVisible();

  await openSettings(lea.page, goalIds[1]);

  await expect(lea.page.getByLabel('Ta promesse')).toBeVisible();

  await expect(members(lea.page)).toContainText(['Toi', 'Zoé']);
});

test('the creator removes a member and replaces the link, and no one else can', async ({
  page,
  db,
  signedInUser,
  lea,
}) => {
  const { link, goalIds } = await insertGroup(db, [signedInUser, lea, 'Zoé']);

  await open(page, `/objectifs/${goalIds[0]}`);

  await page.getByRole('button', { name: 'Retirer Léa' }).click();

  const removed = page.waitForRequest(request => request.method() === 'POST');

  await page.getByRole('button', { name: 'Oui, retirer' }).click();

  const request = await removed;

  await expect(members(page)).toContainText(['Toi', 'Zoé']);

  const linkField = page.getByLabel('Le lien du groupe');

  await expect(linkField).not.toHaveValue(new RegExp(link, 'u'));

  await open(lea.page, '/');

  await expect(lea.page.getByText('Aucun objectif')).toBeVisible();

  await open(lea.page, link);

  await expect(lea.page.getByRole('heading', { name: 'Ce lien ne mène à personne' })).toBeVisible();

  const secondLink = await linkField.inputValue();

  await open(lea.page, secondLink);

  await page.getByRole('button', { name: 'Changer le lien' }).click();

  await page.getByRole('button', { name: 'Oui, changer' }).click();

  await expect(linkField).not.toHaveValue(secondLink);

  await lea.page.getByRole('button', { name: 'Rejoindre' }).click();

  await expect(lea.page.getByRole('heading', { name: 'Ce lien ne mène à personne' })).toBeVisible();

  await join(lea.page, await linkField.inputValue());

  const leaGoalId = lea.page.url().split('/').at(-1) ?? '';

  const replay = await lea.page.request.post(request.url(), {
    headers: { ...(await request.allHeaders()), cookie: await cookiesOf(lea.page) },
    data: request.postData()?.replace(goalIds[0], leaGoalId).replace(goalIds[1], goalIds[2]),
  });

  expect(await replay.text()).toContain('Only the creator can change the group');
});

test('the creator stops the goal for everyone, and each member is told until they close it', async ({
  page,
  db,
  signedInUser,
  lea,
}) => {
  const { goalIds } = await insertGroup(db, [lea, signedInUser, 'Zoé']);

  await openSettings(lea.page, goalIds[0]);

  await lea.page.getByRole('button', { name: 'Arrêter pour tout le monde' }).click();

  await lea.page.getByRole('button', { name: 'Oui, on arrête' }).click();

  await expect(lea.page.getByRole('link', { name: 'Créer mon premier objectif' })).toBeVisible();

  await page.reload();

  const message = page.getByRole('region', { name: 'Léa a arrêté Pompes' });

  await expect(message).toBeVisible();

  await expect(goalCard(page, 'Pompes')).toHaveCount(0);

  await message.getByRole('button', { name: 'Fermer' }).click();

  await expect(message).toBeHidden();

  await page.reload();

  await expect(page.getByRole('link', { name: 'Créer mon premier objectif' })).toBeVisible();
});

test('on 1 January, each member chooses, and gets the target the creator set since', async ({
  page,
  db,
  signedInUser,
  lea,
}) => {
  const year = Number(dayFromNow(0).slice(0, 4));
  const startDate = `${year - 1}-12-01`;

  const { goalIds } = await insertGroup(db, [signedInUser, lea, 'Zoé', 'Éric'], { startDate });

  await open(lea.page, '/');

  const leaBlock = lea.page.getByRole('region', { name: `Ton année ${year - 1} est finie` });

  await expect(leaBlock.getByText('2 pompes par jour')).toBeVisible();

  await expect(leaBlock.getByRole('button', { name: 'Adapter : Pompes' })).toHaveCount(0);

  await page.reload();

  await page.getByRole('button', { name: 'Adapter : Pompes' }).click();

  await page.getByLabel('Objectif (pompes)').fill('5');

  await page.getByRole('button', { name: 'Enregistrer' }).click();

  await expect(goalCard(page, 'Pompes').getByText('0 sur 5 pompes')).toBeVisible();

  expect(await targetsOf(db, goalIds[1])).toStrictEqual([{ appliesFrom: startDate, target: 2 }]);

  await openSettings(page, goalIds[0]);

  await page.getByRole('button', { name: 'Quitter le groupe' }).click();

  await page.getByRole('button', { name: 'Oui, j’abandonne' }).click();

  await expect(page.getByRole('link', { name: 'Créer mon premier objectif' })).toBeVisible();

  await lea.page.reload();

  await expect(leaBlock.getByText('5 pompes par jour')).toBeVisible();

  await leaBlock.getByRole('button', { name: 'Garder : Pompes' }).click();

  await expect(goalCard(lea.page, 'Pompes').getByText('0 sur 5 pompes')).toBeVisible();

  expect(await targetsOf(db, goalIds[1])).toStrictEqual([
    { appliesFrom: startDate, target: 2 },
    { appliesFrom: `${year}-01-01`, target: 5 },
  ]);
});

test('a member who drops the goal on 1 January leaves the group', async ({
  page,
  db,
  signedInUser,
}) => {
  const year = Number(dayFromNow(0).slice(0, 4));

  const { goalIds } = await insertGroup(db, ['Zoé', signedInUser], {
    startDate: `${year - 1}-12-01`,
  });

  await page.reload();

  await page.getByRole('button', { name: 'Abandonner : Pompes' }).click();

  await expect(page.getByText('Le groupe continue sans toi')).toBeVisible();

  await page.getByRole('button', { name: 'Oui, j’abandonne' }).click();

  await expect(page.getByRole('link', { name: 'Créer mon premier objectif' })).toBeVisible();

  const dropped = await db.select().from(goal).where(eq(goal.id, goalIds[1]));

  expect(dropped[0].droppedAt).not.toBeNull();
});
