import { expect, type Page } from '@playwright/test';
import { eq } from 'drizzle-orm';

import { friendship } from '@/lib/db/friend-schema';
import { entry, goal } from '@/lib/db/goal-schema';

import { dayFromNow, goalCard, open, signInAsNewUser } from './fixtures';
import { insertGoal, test } from './friend-fixtures';
import { insertGroup } from './group-fixtures';

const members = (page: Page) =>
  page.getByRole('region', { name: 'Ton groupe' }).getByRole('listitem');

const join = async (page: Page, link: string, visibility = 'Juste le groupe') => {
  await open(page, link);

  await page.getByRole('radio', { name: visibility }).check();

  await page.getByRole('button', { name: 'Rejoindre' }).click();

  await expect(members(page).first()).toBeVisible();
};

test('a user creates a goal for a group, and someone else joins it through the link', async ({
  page,
  browser,
}) => {
  await open(page, '/objectifs/nouveau');

  await expect(page.getByRole('radio', { name: 'Seul' })).toBeChecked();

  await page.getByLabel('Ta promesse').fill('Pompes');

  await page.getByLabel('Unité').fill('pompes');

  await page.getByLabel('Objectif', { exact: true }).fill('1');

  await page.getByRole('radio', { name: 'En groupe' }).check();

  await page.getByRole('button', { name: 'Chiche !' }).click();

  const link = await page.getByLabel('Le lien du groupe').inputValue();

  await expect(members(page)).toHaveText([/^Toi0 sur 1 pompes aujourd’hui/u]);

  const leaPage = await browser.newPage();

  await open(leaPage, link);

  await expect(leaPage.getByRole('heading', { name: 'Camille te défie' })).toBeVisible();

  await expect(leaPage.getByText('Pompes : 1 pompes par jour')).toBeVisible();

  await leaPage.getByRole('link', { name: 'J’ai déjà un compte' }).click();

  await expect(leaPage).toHaveURL(/invitation=/u);

  await leaPage.close();
});

test('members see each other in this goal only, friends outside see a solo goal', async ({
  page,
  db,
  signedInUser,
  lea,
  browser,
}) => {
  const { link, groupId, goalIds } = await insertGroup(db, ['Zoé', 'Éric'], {
    startDate: dayFromNow(-3),
  });

  await db.insert(entry).values({ goalId: goalIds[0], day: dayFromNow(0), amount: 2 });

  const [zoe] = await db.select().from(goal).where(eq(goal.id, goalIds[0]));

  const otherId = await insertGoal(db, {
    userId: zoe.userId,
    title: 'Arrêter de ronfler',
    visibility: 'public',
  });

  await join(page, link, 'Mes amis aussi');

  await expect(page.getByRole('button', { name: /^Modifier/u })).toHaveCount(1);

  await expect(members(page)).toHaveText([
    /^Toi0 sur 2 pompes aujourd’hui/u,
    /^Éric0 sur 2 pompes aujourd’hui/u,
    /^Zoé2 sur 2 pompes aujourd’hui1 jour de suite/u,
  ]);

  await expect(page.getByLabel('Le lien du groupe')).toHaveValue(new RegExp(link, 'u'));

  const sent = await page.request.get(page.url());

  const html = await sent.text();

  for (const secret of [zoe.userId, otherId, 'Arrêter de ronfler', '@example.com']) {
    expect(html).not.toContain(secret);
  }

  expect(await db.$count(friendship, eq(friendship.userId, zoe.userId))).toBe(0);

  await page.getByRole('link', { name: 'Retour à mes objectifs' }).click();

  const card = goalCard(page, 'Pompes');

  await expect(card.getByText('1 sur 3 l’a fait aujourd’hui')).toBeVisible();

  await card.getByRole('button', { name: '+1' }).dblclick();

  await expect(card.getByText('2 sur 3 l’ont fait aujourd’hui')).toBeVisible();

  await expect(card.getByRole('button', { name: 'Annuler' })).toBeEnabled();

  await open(lea.page, `/amis/${signedInUser.id}`);

  await expect(goalCard(lea.page, 'Pompes').getByText('1 jour de suite')).toBeVisible();

  for (const path of [`/amis/${signedInUser.id}`, '/']) {
    const seen = await lea.page.request.get(path);

    const body = await seen.text();

    expect(body).toContain('Pompes');

    for (const secret of ['Zoé', 'Éric', groupId, link]) {
      expect(body).not.toContain(secret);
    }
  }

  const visitor = await browser.newPage();

  const preview = await visitor.request.get(link);

  const previewHtml = await preview.text();

  expect(previewHtml).toContain('Zoé');

  expect(previewHtml).not.toContain('Éric');

  await visitor.close();
});

test('a link that cannot be joined says why', async ({ page, db }) => {
  const full = await insertGroup(
    db,
    Array.from({ length: 20 }, (_, index) => `Membre ${index}`),
  );

  const over = await insertGroup(db, ['Zoé'], { droppedAt: new Date() });

  const joinable = await insertGroup(db, ['Zoé']);

  await open(page, `/invitation/${crypto.randomUUID()}`);

  await expect(page.getByRole('heading', { name: 'Ce lien ne mène à personne' })).toBeVisible();

  await open(page, full.link);

  await expect(page.getByRole('heading', { name: 'Ce groupe est complet' })).toBeVisible();

  await open(page, over.link);

  await expect(page.getByRole('heading', { name: 'Cet objectif est terminé' })).toBeVisible();

  await join(page, joinable.link);

  await open(page, joinable.link);

  await expect(page.getByRole('heading', { name: 'Tu es déjà dans ce groupe' })).toBeVisible();

  await page.getByRole('link', { name: 'Voir l’objectif' }).click();

  await expect(members(page)).toHaveCount(2);
});

test('two users cannot take the last place of a group together', async ({ page, db, browser }) => {
  const { link, groupId } = await insertGroup(
    db,
    Array.from({ length: 19 }, (_, index) => `Membre ${index}`),
  );

  const otherPage = await browser.newPage();

  await signInAsNewUser(otherPage, db);

  const pages = [page, otherPage];

  await Promise.all(pages.map(async item => open(item, link)));

  await Promise.all(
    pages.map(async item => item.getByRole('button', { name: 'Rejoindre' }).click()),
  );

  await expect(async () => {
    const full = await Promise.all(
      pages.map(async item =>
        item.getByRole('heading', { name: 'Ce groupe est complet' }).isVisible(),
      ),
    );

    expect(full.filter(Boolean)).toHaveLength(1);
  }).toPass();

  expect(await db.$count(goal, eq(goal.groupId, groupId))).toBe(20);

  await otherPage.close();
});

test('a member changes who sees a group goal, never its title or target', async ({
  page,
  db,
  signedInUser,
}) => {
  const { link } = await insertGroup(db, ['Zoé']);

  await join(page, link);

  const groupGoalId = page.url().split('/').at(-1) ?? '';

  await expect(page.getByText('Visible par ton groupe uniquement')).toBeVisible();

  await page.getByRole('button', { name: 'Changer l’objectif' }).click();

  await expect(page.getByLabel('Ta promesse')).toHaveCount(0);

  await page.getByRole('radio', { name: 'Mes amis aussi' }).check();

  await page.getByRole('button', { name: 'Enregistrer' }).click();

  await expect(page.getByText('Visible par ton groupe et tes amis')).toBeVisible();

  const soloGoalId = await insertGoal(db, {
    userId: signedInUser.id,
    title: 'Lire',
    visibility: 'private',
  });

  await open(page, `/objectifs/${soloGoalId}`);

  await page.getByRole('button', { name: 'Changer l’objectif' }).click();

  const edited = page.waitForRequest(request => request.method() === 'POST');

  await page.getByRole('button', { name: 'Enregistrer' }).click();

  const request = await edited;

  const replay = await page.request.post(request.url(), {
    headers: await request.allHeaders(),
    data: request.postData()?.replace(soloGoalId, groupGoalId),
  });

  expect(await replay.text()).toContain('A member cannot change the title or the target');
});
