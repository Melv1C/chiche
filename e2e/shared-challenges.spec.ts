import { expect, type Page } from '@playwright/test';
import { eq } from 'drizzle-orm';

import { friendship } from '@/lib/db/friend-schema';
import { goal } from '@/lib/db/goal-schema';

import { insertChallenge, insertChallengeGroup, test, thisMonday } from './challenge-fixtures';
import { dayFromNow, goalCard, open, openGoal, progress } from './fixtures';
import { feed, insertGoal } from './friend-fixtures';
import { join, members } from './group-fixtures';

const summaryOf = (reader: Page) => reader.getByRole('region', { name: 'Défi terminé : Pompes' });

test('the score of a late member starts on their arrival, and the creator changes only the title', async ({
  page,
  db,
  signedInUser,
  zoe,
}) => {
  const { goalId, link } = await insertChallengeGroup(db, signedInUser.id, {
    from: -4,
    length: 5,
    done: [0, 1],
  });

  await join(zoe.page, link);

  await expect(members(zoe.page)).toHaveText([
    /^Toi0 sur 5 pompes aujourd’hui$/u,
    /^Camille0 sur 5 pompes aujourd’hui2 jours sur 4$/u,
  ]);

  await open(zoe.page, '/');

  const card = goalCard(zoe.page, 'Pompes');

  await expect(card.getByText('0 sur 2 l’a fait aujourd’hui')).toBeVisible();

  await card.getByRole('button', { name: 'Fait' }).click();

  await expect(zoe.page.getByText('Défi relevé')).toBeVisible();

  await zoe.page.getByRole('button', { name: 'Continuer' }).click();

  await openGoal(zoe.page, 'Pompes');

  await expect(progress(zoe.page).getByText('1 jour sur 1')).toBeVisible();

  const soloId = await insertGoal(db, {
    userId: signedInUser.id,
    title: 'Lire',
    visibility: 'private',
  });

  await open(page, `/objectifs/${soloId}`);

  await page.getByRole('button', { name: 'Changer l’objectif' }).click();

  const edited = page.waitForRequest(request => request.method() === 'POST');

  await page.getByRole('button', { name: 'Enregistrer' }).click();

  const request = await edited;

  const replay = await page.request.post(request.url(), {
    headers: await request.allHeaders(),
    data: request.postData()?.replace(soloId, goalId),
  });

  expect(await replay.text()).toContain('The target of this goal cannot change');

  await open(page, `/objectifs/${goalId}`);

  await expect(members(page)).toContainText(['Toi', /^Zoé.*1 jour sur 1/u]);

  await page.getByRole('button', { name: 'Changer le défi' }).click();

  await expect(page.getByLabel(/^Objectif/u)).toHaveCount(0);

  await page.getByLabel('Ta promesse').fill('Abdos');

  await page.getByRole('button', { name: 'Enregistrer' }).click();

  await expect(page.getByRole('heading', { name: 'Abdos' })).toBeVisible();

  await open(zoe.page, '/');

  await expect(goalCard(zoe.page, 'Abdos')).toBeVisible();

  await page.getByRole('button', { name: 'Changer le défi' }).click();

  await page.getByRole('button', { name: 'Arrêter pour tout le monde' }).click();

  await page.getByRole('button', { name: 'Oui, on arrête' }).click();

  await expect(page.getByRole('heading', { name: 'Abdos' })).toHaveCount(0);

  await zoe.page.reload();

  await expect(zoe.page.getByRole('heading', { name: 'Camille a arrêté Abdos' })).toBeVisible();
});

test('the home card counts who has done the week, and leaves it out on a rest day', async ({
  page,
  db,
  signedInUser,
  zoe,
}) => {
  const challenges: [string, Parameters<typeof insertChallenge>[2]][] = [
    ['Semaine', { rhythm: 'weekly', from: thisMonday(), length: 2, done: [0] }],
    ['Repos', { from: -1, length: 7, targets: [1, 0, 1, 1, 1, 1, 1] }],
  ];

  for (const [title, values] of challenges) {
    const { groupId, goalId } = await insertChallengeGroup(db, signedInUser.id, {
      ...values,
      done: [],
    });

    await insertChallenge(db, zoe.id, { ...values, groupId });

    await db.update(goal).set({ title }).where(eq(goal.id, goalId));
  }

  await page.reload();

  await expect(goalCard(page, 'Semaine').getByText('1 sur 2 l’a fait cette semaine')).toBeVisible();

  await expect(goalCard(page, 'Repos').getByText('Repos', { exact: true }).last()).toBeVisible();

  await expect(goalCard(page, 'Repos').getByText(/sur 2/u)).toHaveCount(0);
});

test('each member gets their own summary, and the group sees the final score once corrections are over', async ({
  page,
  db,
  signedInUser,
  lea,
  zoe,
}) => {
  await db.insert(friendship).values([
    { userId: lea.id, friendId: zoe.id },
    { userId: zoe.id, friendId: lea.id },
  ]);

  const ended = { from: -7, length: 7, done: [4, 5, 6] };

  const { groupId, goalId } = await insertChallengeGroup(db, signedInUser.id, ended);

  const zoeGoalId = await insertChallenge(db, zoe.id, { ...ended, groupId });

  await db
    .update(goal)
    .set({ startDate: dayFromNow(-3) })
    .where(eq(goal.id, zoeGoalId));

  await open(page, '/');

  await expect(summaryOf(page).getByText('3 jours sur 7')).toBeVisible();

  await open(page, '/amis');

  await expect(feed(page).getByText('a fini son défi')).toHaveCount(0);

  await open(zoe.page, '/');

  await expect(summaryOf(zoe.page).getByText('3 jours sur 3')).toBeVisible();

  await open(page, `/objectifs/${goalId}`);

  await expect(members(page)).toHaveText(['Toi3 jours sur 7', 'Zoé3 jours sur 3']);

  await expect(page.getByLabel('Le lien du groupe')).toHaveCount(0);

  const corrected = { from: -14, length: 7, done: [0, 1] };

  const { groupId: correctedId } = await insertChallengeGroup(db, signedInUser.id, corrected);

  await insertChallenge(db, zoe.id, { ...corrected, groupId: correctedId });

  await open(page, '/amis');

  await expect(feed(page).getByText('Zoé a fini son défi : Pompes, 2 jours sur 7')).toHaveCount(1);

  await open(lea.page, '/amis');

  await expect(feed(lea.page).getByText('a fini son défi')).toHaveCount(0);
});
