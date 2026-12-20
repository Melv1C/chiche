import { expect, type Page } from '@playwright/test';
import { eq } from 'drizzle-orm';

import { longDate } from '@/features/goals/lib/target-label';
import { entry, goal } from '@/lib/db/goal-schema';

import { insertChallenge } from './challenge-fixtures';
import { dayFromNow, goalCard, open } from './fixtures';
import { feed, test } from './friend-fixtures';

const fillNames = async (page: Page, title: string) => {
  await page.getByLabel('Ton défi').fill(title);

  await page.getByLabel('Unité').fill('pompes');
};

test('a user takes on a public challenge, logs the day, and a friend follows it', async ({
  page,
  lea,
  signedInUser,
}) => {
  await page.getByRole('link', { name: 'Lancer un défi' }).click();

  const submit = page.getByRole('button', { name: 'Chiche !' });
  const today = dayFromNow(0);
  const lastDay = dayFromNow(59);

  await expect(page.getByLabel('Premier jour')).toHaveValue(today);

  await fillNames(page, '');

  await expect(page.getByText('De 1 à 30 pompes. 465 au total.')).toBeVisible();

  await page.getByRole('radio', { name: 'Chaque semaine' }).check();

  await expect(page.getByText('De 1 à 5 pompes. 80 au total.')).toBeVisible();

  await page.getByLabel('Dernier jour').fill(dayFromNow(5));

  await submit.click();

  await expect(page.getByLabel('Ton défi')).toHaveAccessibleDescription('Entre ta promesse');

  await expect(page.getByLabel('Dernier jour')).toHaveAccessibleDescription(
    'Un défi dure au moins 7 jours',
  );

  await page.getByLabel('Dernier jour').fill(dayFromNow(400));

  await submit.click();

  await expect(page.getByLabel('Dernier jour')).toHaveAccessibleDescription(
    'Un défi dure un an au plus',
  );

  await page.getByLabel('Premier jour').fill(dayFromNow(-1));

  await page.getByLabel('Quantité au départ').fill('0');

  await submit.click();

  await expect(page.getByLabel('Premier jour')).toHaveAccessibleDescription(
    'Choisis un jour à partir d’aujourd’hui',
  );

  await expect(page.getByLabel('Quantité au départ')).toHaveAccessibleDescription(
    'Entre un nombre entier à partir de 1',
  );

  await fillNames(page, 'Faire des pompes');

  await page.getByLabel('Premier jour').fill(today);

  await page.getByLabel('Dernier jour').fill(lastDay);

  await page.getByLabel('Quantité au départ').fill('3');

  await page.getByRole('radio', { name: 'Mes amis aussi' }).check();

  await submit.click();

  const card = goalCard(page, 'Faire des pompes');

  await expect(card.getByText('0 sur 3 pompes aujourd’hui')).toBeVisible();

  await expect(card.getByText(/de suite|Record|Jokers/u)).toHaveCount(0);

  await expect(card.locator('figure svg')).toHaveCount(52);

  await card.getByRole('button', { name: 'Fait' }).click();

  await expect(card.getByText('3 sur 3 pompes aujourd’hui')).toBeVisible();

  await expect(card.getByText('1 jour sur 1')).toBeVisible();

  await expect(card.getByRole('button', { name: 'Annuler' })).toBeEnabled();

  await open(lea.page, `/amis/${signedInUser.id}`);

  const friendCard = goalCard(lea.page, 'Faire des pompes');

  await expect(friendCard.getByText('3 sur 3 pompes aujourd’hui')).toBeVisible();

  await expect(friendCard.getByText('1 jour sur 1')).toBeVisible();

  await open(lea.page, '/');

  await expect(
    feed(lea.page).getByText('Camille a tenu son défi du jour : Faire des pompes, 3 pompes'),
  ).toBeVisible();

  await expect(
    feed(lea.page).getByText(
      `Camille se lance un défi : Faire des pompes, du ${longDate(today)} au ${longDate(lastDay)}`,
    ),
  ).toBeVisible();

  await page.reload();

  await expect(card.getByText('3 sur 3 pompes aujourd’hui')).toBeVisible();

  await expect(card.getByRole('button')).toHaveCount(0);
});

test('a user restores the amount of the day, and corrects a missed day', async ({
  page,
  db,
  signedInUser,
  lea,
}) => {
  const goalId = await insertChallenge(db, signedInUser.id, { from: -2, length: 30, done: [0] });

  await db.insert(entry).values({ goalId, day: dayFromNow(0), amount: 1 });

  await page.reload();

  const card = goalCard(page, 'Pompes');

  await expect(card.getByText('1 jour sur 2')).toBeVisible();

  await expect(
    card.getByRole('figure', { name: 'Cosse : jour 3 sur 30, 1 fait, 1 manqué' }),
  ).toBeVisible();

  await card.getByRole('button', { name: 'Fait' }).click();

  await expect(card.getByText('2 jours sur 3')).toBeVisible();

  await card.getByRole('button', { name: 'Annuler' }).click();

  await expect(card.getByRole('button', { name: 'Fait' })).toBeEnabled();

  await page.reload();

  await expect(card.getByText('1 sur 3 pompes aujourd’hui')).toBeVisible();

  await card.getByRole('link', { name: 'Pompes' }).click();

  await expect(page.getByRole('listitem')).toHaveCount(3);

  const yesterday = page.getByRole('listitem').nth(1);

  await expect(yesterday.getByText('0 sur 2 pompes')).toBeVisible();

  await yesterday.getByRole('button', { name: 'Modifier' }).click();

  await yesterday.getByRole('spinbutton').fill('2');

  await yesterday.getByRole('button', { name: 'Enregistrer' }).click();

  await expect(yesterday.getByText('2 sur 2 pompes')).toBeVisible();

  await page.getByRole('link', { name: 'Retour à mes objectifs' }).click();

  await expect(card.getByText('2 jours sur 2')).toBeVisible();

  await open(lea.page, `/amis/${signedInUser.id}`);

  await expect(lea.page.getByText('Aucun objectif public')).toBeVisible();

  await open(lea.page, '/');

  await expect(feed(lea.page).getByText('Rien à signaler')).toBeVisible();
});

test('a user changes only the title and the visibility of a challenge, then drops it', async ({
  page,
  db,
  signedInUser,
}) => {
  const goalId = await insertChallenge(db, signedInUser.id, { from: 0, length: 30 });

  await open(page, `/objectifs/${goalId}`);

  await page.getByRole('button', { name: 'Changer le défi' }).click();

  await expect(page.getByLabel(/^Objectif/u)).toHaveCount(0);

  await page.getByLabel('Ta promesse').fill('Pompes du soir');

  await page.getByRole('radio', { name: 'Mes amis aussi' }).check();

  const edited = page.waitForRequest(request => request.method() === 'POST');

  await page.getByRole('button', { name: 'Enregistrer' }).click();

  const request = await edited;

  await expect(page.getByRole('heading', { name: 'Pompes du soir' })).toBeVisible();

  await expect(page.getByText('Visible par tes amis')).toBeVisible();

  const body = request.postData() ?? '';

  const withTarget = body.replace(
    /"k":\["title"(?<between>.*?)"v":\[/u,
    '"k":["target","title"$<between>"v":[{"t":0,"s":99},',
  );

  expect(withTarget).toContain('"s":99');

  const response = await page.request.post(request.url(), {
    headers: await request.allHeaders(),
    data: withTarget,
  });

  expect(await response.text()).toContain('Only a goal without an end date changes its target');

  await page.getByRole('button', { name: 'Changer le défi' }).click();

  await page.getByRole('button', { name: 'Abandonner le défi' }).click();

  await page.getByRole('button', { name: 'Oui, j’abandonne' }).click();

  await expect(page.getByRole('link', { name: 'Lancer un défi' })).toBeVisible();

  await expect(page.getByText('Pompes du soir')).toHaveCount(0);
});

test('a challenge says when it starts, then gives way to its summary after its last day', async ({
  page,
  db,
  signedInUser,
}) => {
  const startDate = dayFromNow(3);

  await insertChallenge(db, signedInUser.id, { from: 3, length: 7 });

  await page.reload();

  const card = goalCard(page, 'Pompes');

  await expect(card.getByText(`Commence le ${longDate(startDate)}`)).toBeVisible();

  await expect(card.getByRole('button')).toHaveCount(0);

  await db.delete(goal).where(eq(goal.userId, signedInUser.id));

  const endedId = await insertChallenge(db, signedInUser.id, { from: -13, length: 7 });

  await open(page, `/objectifs/${endedId}`);

  await expect(page.getByRole('listitem')).toHaveCount(1);

  await page.getByRole('link', { name: 'Retour à mes objectifs' }).click();

  await expect(page.getByRole('region', { name: 'Défi terminé : Pompes' })).toBeVisible();

  await expect(card).toHaveCount(0);

  const closedId = await insertChallenge(db, signedInUser.id, { from: -14, length: 7 });

  await page.goto(`/objectifs/${closedId}`);

  await expect(page).toHaveURL(/\/$/u);
});
