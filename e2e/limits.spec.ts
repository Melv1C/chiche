import { expect, type Page } from '@playwright/test';
import { eq } from 'drizzle-orm';

import { event } from '@/lib/db/event-schema';
import { entry, goal, goalTarget } from '@/lib/db/goal-schema';

import { dayFromNow, goalCard, open, type Database } from './fixtures';
import { feed, test } from './friend-fixtures';

const insertLimit = async (
  db: Database,
  values: { userId: string; rhythm: 'daily' | 'weekly' | 'yearly'; startDate: string },
  target: number,
) => {
  const [{ goalId }] = await db
    .insert(goal)
    .values({
      ...values,
      title: 'Alcool',
      unit: 'verres',
      direction: 'less',
      visibility: 'public',
    })
    .returning({ goalId: goal.id });

  await db.insert(goalTarget).values({ goalId, appliesFrom: values.startDate, target });

  return goalId;
};

const mascot = (page: Page) => page.getByRole('img', { name: 'Pois chiche' });
const pod = (page: Page) => goalCard(page, 'Alcool').getByRole('figure');

test('a user creates a limit, goes past it and undoes it, and friends see where it stands', async ({
  page,
  signedInUser,
  lea,
}) => {
  await open(page, '/objectifs/nouveau');

  await expect(page.getByRole('radio', { name: 'Au moins' })).toBeChecked();

  await page.getByRole('radio', { name: 'En groupe' }).check();

  await page.getByRole('radio', { name: 'Au plus' }).check();

  await expect(page.getByRole('radio', { name: 'En groupe' })).toHaveCount(0);

  await page.getByLabel('Ta promesse').fill('Alcool');

  await page.getByLabel('Unité').fill('verres');

  await page.getByRole('radio', { name: 'Par semaine' }).check();

  await page.getByRole('radio', { name: 'Mes amis aussi' }).check();

  await page.getByRole('button', { name: 'Chiche !' }).click();

  await expect(page.getByLabel('Objectif', { exact: true })).toHaveAccessibleDescription(
    'Entre un nombre entier à partir de 0',
  );

  await page.getByLabel('Objectif', { exact: true }).fill('2');

  await page.getByRole('button', { name: 'Chiche !' }).click();

  const card = goalCard(page, 'Alcool');
  const add = card.getByRole('button', { name: '+1' });

  await expect(card.getByText('au plus 2 verres par semaine : 0 verres')).toBeVisible();

  await expect(pod(page)).toHaveAccessibleName('Cosse : reste 2 sur 2 verres');

  await expect(mascot(page)).toHaveAccessibleName(/moqueur$/u);

  await add.click();

  await expect(pod(page)).toHaveAccessibleName('Cosse : reste 1 sur 2 verres');

  await expect(mascot(page)).toHaveAccessibleName(/moqueur$/u);

  await add.click();

  await expect(mascot(page)).toHaveAccessibleName(/méfiant$/u);

  await add.click();

  await expect(card.getByText('au plus 2 verres par semaine : 3 verres, 1 de trop')).toBeVisible();

  await expect(pod(page)).toHaveAccessibleName('Cosse : 1 de trop');

  await expect(mascot(page)).toHaveAccessibleName(/boudeur$/u);

  await expect(card.getByRole('button', { name: 'Annuler' })).toBeEnabled();

  await open(lea.page, `/amis/${signedInUser.id}`);

  await expect(
    goalCard(lea.page, 'Alcool').getByText('au plus 2 verres par semaine : 3 verres, 1 de trop'),
  ).toBeVisible();

  await expect(pod(lea.page)).toHaveAccessibleName('Cosse : 1 de trop');

  await open(lea.page, '/');

  await expect(feed(lea.page).getByRole('listitem')).toHaveCount(2);

  await expect(
    feed(lea.page).getByText('promet : Alcool, au plus 2 verres par semaine'),
  ).toBeVisible();

  await expect(feed(lea.page).getByText('Chiche !')).toBeVisible();

  await card.getByRole('button', { name: 'Annuler' }).click();

  await expect(mascot(page)).toHaveAccessibleName(/méfiant$/u);

  await expect(pod(page)).toHaveAccessibleName('Cosse : reste 0 sur 2 verres');
});

test('the streak of a limit follows a slip, an undo and a correction, and a joker saves it', async ({
  page,
  db,
  signedInUser,
}) => {
  // oxlint-disable-next-line playwright/no-skipped-test
  test.skip(Number(dayFromNow(0).slice(8)) < 4, 'The 3 past days must be in the current month');

  const startDate = dayFromNow(-3);

  const goalId = await insertLimit(db, { userId: signedInUser.id, rhythm: 'daily', startDate }, 0);

  await db.insert(entry).values({ goalId, day: dayFromNow(-2), amount: 1 });

  await page.reload();

  const card = goalCard(page, 'Alcool');

  await expect(card.getByText('2 jours de suite')).toBeVisible();

  await expect(card.getByText('Jokers restants : 1')).toBeVisible();

  await expect(pod(page)).toHaveAccessibleName(/tenu$/u);

  await card.getByRole('button', { name: '+1' }).click();

  await expect(card.getByText('2 jours de suite')).toBeVisible();

  await expect(card.getByText('Jokers restants : 0')).toBeVisible();

  await expect(pod(page)).toHaveAccessibleName(/1 de trop \(joker\)$/u);

  await card.getByRole('button', { name: 'Annuler' }).click();

  await expect(card.getByText('Jokers restants : 1')).toBeVisible();

  await card.getByRole('link', { name: 'Alcool' }).click();

  await expect(page.getByText('au plus 0 verres par jour : 0 verres')).toBeVisible();

  const slip = page.getByRole('listitem').nth(2);

  await slip.getByRole('button', { name: 'Modifier' }).click();

  await slip.getByRole('spinbutton').fill('0');

  await slip.getByRole('button', { name: 'Enregistrer' }).click();

  await expect(slip.getByText('0 verres')).toBeVisible();

  await page.getByRole('link', { name: 'Retour à mes objectifs' }).click();

  await expect(card.getByText('3 jours de suite')).toBeVisible();

  await expect(card.getByText('Jokers restants : 2')).toBeVisible();
});

test('a user changes a limit to 0, and nothing tells friends about a slip', async ({
  page,
  db,
  signedInUser,
}) => {
  const startDate = dayFromNow(0);

  const goalId = await insertLimit(db, { userId: signedInUser.id, rhythm: 'yearly', startDate }, 5);

  await open(page, `/objectifs/${goalId}`);

  await page.getByRole('button', { name: 'Changer l’objectif' }).click();

  await page.getByLabel('Objectif (verres)').fill('');

  await page.getByRole('button', { name: 'Enregistrer' }).click();

  await expect(page.getByLabel('Objectif (verres)')).toHaveAccessibleDescription(
    'Entre un nombre entier à partir de 0',
  );

  await page.getByLabel('Objectif (verres)').fill('0');

  await page.getByRole('button', { name: 'Enregistrer' }).click();

  await expect(page.getByText(/^au plus 0 verres en \d{4} : 0 verres$/u)).toBeVisible();

  await page.getByRole('link', { name: 'Retour à mes objectifs' }).click();

  await expect(pod(page)).toHaveAccessibleName('Cosse : tenu');

  await goalCard(page, 'Alcool').getByRole('button', { name: '+1' }).click();

  await expect(pod(page)).toHaveAccessibleName('Cosse : 1 de trop');

  await expect(goalCard(page, 'Alcool').getByRole('button', { name: 'Annuler' })).toBeVisible();

  const events = await db.select().from(event).where(eq(event.goalId, goalId));

  expect(events.map(({ kind }) => kind).toSorted()).toStrictEqual(['badge', 'retargeted']);
});

test('a user keeps a limit of last year, with another number', async ({
  page,
  db,
  signedInUser,
}) => {
  const startDate = `${Number(dayFromNow(0).slice(0, 4)) - 1}-12-01`;

  await insertLimit(db, { userId: signedInUser.id, rhythm: 'weekly', startDate }, 2);

  await page.reload();

  await expect(page.getByText('au plus 2 verres par semaine')).toBeVisible();

  await page.getByRole('button', { name: 'Adapter : Alcool' }).click();

  await page.getByLabel('Objectif (verres)').fill('0');

  await page.getByRole('button', { name: 'Enregistrer' }).click();

  await expect(
    goalCard(page, 'Alcool').getByText('au plus 0 verres par semaine : 0 verres'),
  ).toBeVisible();
});
