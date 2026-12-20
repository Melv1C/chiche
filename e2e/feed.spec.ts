import { expect, type Page } from '@playwright/test';
import { eq } from 'drizzle-orm';

import { event } from '@/lib/db/event-schema';
import { friendship } from '@/lib/db/friend-schema';
import { entry, goal, goalTarget } from '@/lib/db/goal-schema';

import {
  dayFromNow,
  goalCard,
  open,
  signInAsNewUser,
  test as base,
  type Database,
} from './fixtures';

const test = base.extend<{ lea: { id: string; page: Page } }>({
  lea: async ({ browser, db, signedInUser }, provide) => {
    const page = await browser.newPage();

    const { id } = await signInAsNewUser(page, db, 'Léa');

    await db.insert(friendship).values([
      { userId: signedInUser.id, friendId: id },
      { userId: id, friendId: signedInUser.id },
    ]);

    await provide({ id, page });

    await page.close();
  },
});

const insertGoal = async (
  db: Database,
  values: { userId: string; title: string; visibility: 'private' | 'public' },
) => {
  const today = dayFromNow(0);

  const [{ goalId }] = await db
    .insert(goal)
    .values({ ...values, unit: 'pages', rhythm: 'daily', startDate: today })
    .returning({ goalId: goal.id });

  await db.insert(goalTarget).values({ goalId, appliesFrom: today, target: 2 });

  return goalId;
};

const createGoal = async (page: Page, title: string, visibility: string) => {
  await open(page, '/objectifs/nouveau');

  await page.getByLabel('Ta promesse').fill(title);

  await page.getByLabel('Unité').fill('séances');

  await page.getByLabel('Objectif', { exact: true }).fill('5');

  await page.getByRole('radio', { name: 'Par semaine' }).check();

  await page.getByRole('radio', { name: visibility }).check();

  await page.getByRole('button', { name: 'Chiche !' }).click();

  await expect(goalCard(page, title)).toBeVisible();
};

const tap = async (page: Page, title: string, button: string) => {
  const isSaved = page.waitForResponse(response => response.request().method() === 'POST');

  await goalCard(page, title).getByRole('button', { name: button }).click();

  await isSaved;
};

const changeTarget = async (page: Page, title: string, target: string) => {
  await open(page, '/');

  await goalCard(page, title).getByRole('link', { name: title }).click();

  await page.getByRole('button', { name: 'Changer l’objectif' }).click();

  await page.getByLabel(/^Objectif/u).fill(target);

  await page.getByRole('button', { name: 'Enregistrer' }).click();

  await expect(page.getByText(`${target} séances par semaine`)).toBeVisible();
};

const feed = (page: Page) => page.getByRole('region', { name: 'Du côté de tes amis' });

test('the feed shows what friends did on public goals only, newest first', async ({
  page,
  db,
  lea,
}) => {
  await createGoal(lea.page, 'Arrêter de ronfler', 'Juste moi');

  await changeTarget(lea.page, 'Arrêter de ronfler', '1');

  await open(lea.page, '/');

  await tap(lea.page, 'Arrêter de ronfler', '+1');

  await open(page, '/');

  await expect(feed(page).getByText('Rien à signaler')).toBeVisible();

  await createGoal(lea.page, 'Courir', 'Mes amis aussi');

  await changeTarget(lea.page, 'Courir', '3');

  await open(page, '/');

  await expect(feed(page).getByRole('listitem')).toContainText([
    'Léa passe de 5 à 3 séances par semaine : Courir',
    'Léa promet : Courir, 5 séances par semaine',
  ]);

  await expect(feed(page).getByRole('listitem')).toHaveCount(2);

  const sent = await page.request.get('/');

  const html = await sent.text();

  expect(html).toContain('Courir');

  expect(html).not.toContain('ronfler');

  expect(html).not.toContain('Premier pois');

  await open(lea.page, '/');

  await expect(feed(lea.page).getByText('Rien à signaler')).toBeVisible();

  await db.update(goal).set({ visibility: 'private' }).where(eq(goal.title, 'Courir'));

  await page.reload();

  await expect(feed(page).getByText('Rien à signaler')).toBeVisible();
});

test('a target reached then undone leaves no event, and reached again shows one', async ({
  page,
  db,
  lea,
}) => {
  const goalId = await insertGoal(db, { userId: lea.id, title: 'Lire', visibility: 'public' });

  await db.insert(entry).values({ goalId, day: dayFromNow(0), amount: 1 });

  await open(lea.page, '/');

  const reached = feed(page).getByText('Léa a atteint son objectif : Lire, 2 pages par jour');

  await tap(lea.page, 'Lire', '+1');

  await page.reload();

  await expect(reached).toBeVisible();

  await expect(feed(page).getByText('Léa a débloqué le badge « Premier pois »')).toBeVisible();

  await lea.page.getByRole('button', { name: 'Continuer' }).click();

  await tap(lea.page, 'Lire', 'Annuler');

  await page.reload();

  await expect(feed(page).getByText('Premier pois')).toBeVisible();

  await expect(reached).toHaveCount(0);

  await tap(lea.page, 'Lire', '+1');

  await tap(lea.page, 'Lire', '+1');

  await page.reload();

  await expect(reached).toHaveCount(1);

  await db.delete(friendship).where(eq(friendship.friendId, lea.id));

  await page.reload();

  await expect(feed(page).getByRole('link', { name: 'Envoyer mon lien' })).toBeVisible();

  await expect(reached).toHaveCount(0);
});

test('a badge earned by several goals hides with any of them, and a secret one keeps its name', async ({
  page,
  db,
  lea,
}) => {
  const goals = { userId: lea.id, visibility: 'public' } as const;

  const goalIds = [
    await insertGoal(db, { ...goals, title: 'Lire' }),
    await insertGoal(db, { ...goals, title: 'Écrire' }),
    await insertGoal(db, { ...goals, title: 'Dessiner' }),
  ];

  await db
    .insert(entry)
    .values(
      goalIds.map((goalId, index) => ({ goalId, day: dayFromNow(0), amount: index === 0 ? 0 : 2 })),
    );

  await open(lea.page, `/objectifs/${goalIds[0]}`);

  await lea.page.getByRole('button', { name: 'Modifier : Aujourd’hui' }).click();

  await lea.page.getByLabel('Aujourd’hui (pages)').fill('2');

  await lea.page.getByRole('button', { name: 'Enregistrer' }).click();

  await expect(lea.page.getByText('Rien à te reprocher')).toBeVisible();

  const secret = feed(page).getByText('Léa a débloqué un badge secret');

  await page.reload();

  await expect(secret).toBeVisible();

  expect(await page.content()).not.toContain('Rien à te reprocher');

  for (const goalId of goalIds) {
    await db.update(goal).set({ visibility: 'private' }).where(eq(goal.id, goalId));

    await page.reload();

    await expect(feed(page)).toBeVisible();

    await expect(secret).toHaveCount(0);

    await db.update(goal).set({ visibility: 'public' }).where(eq(goal.id, goalId));
  }
});

test('a button loads the older events', async ({ page, db, lea }) => {
  const goalId = await insertGoal(db, { userId: lea.id, title: 'Lire', visibility: 'public' });

  await db.insert(event).values(
    Array.from({ length: 12 }, (_, index) => ({
      goalId,
      kind: 'retargeted' as const,
      previousTarget: index + 1,
      target: index + 2,
    })),
  );

  await open(page, '/');

  const events = feed(page).getByRole('listitem');

  await expect(events).toHaveCount(10);

  await expect(events.first()).toContainText('Léa passe de 12 à 13 pages par jour');

  await feed(page).getByRole('button', { name: 'Voir plus' }).click();

  await expect(events).toHaveCount(12);

  await expect(events.last()).toContainText('Léa passe de 1 à 2 pages par jour');

  await expect(feed(page).getByRole('button', { name: 'Voir plus' })).toBeHidden();
});
