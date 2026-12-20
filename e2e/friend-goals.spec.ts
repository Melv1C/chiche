import { expect } from '@playwright/test';
import { eq } from 'drizzle-orm';

import { friendship } from '@/lib/db/friend-schema';
import { entry, goal, goalTarget } from '@/lib/db/goal-schema';
import { user } from '@/lib/db/schema';

import { dayFromNow, goalCard, open, test, type Database } from './fixtures';

const insertFriend = async (db: Database, userId: string) => {
  const friendId = crypto.randomUUID();

  await db.insert(user).values({ id: friendId, name: 'Léa', email: `${friendId}@example.com` });

  await db.insert(friendship).values([
    { userId, friendId },
    { userId: friendId, friendId: userId },
  ]);

  return friendId;
};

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

  await db.insert(entry).values({ goalId, day: today, amount: 2 });

  return goalId;
};

test('a user sees the public goals of a friend, never the private ones', async ({
  page,
  db,
  signedInUser,
}) => {
  const friendId = await insertFriend(db, signedInUser.id);

  const publicId = await insertGoal(db, { userId: friendId, title: 'Lire', visibility: 'public' });

  const privateId = await insertGoal(db, {
    userId: friendId,
    title: 'Arrêter de ronfler',
    visibility: 'private',
  });

  await open(page, '/amis');

  await page.getByRole('link', { name: 'Léa', exact: true }).click();

  await expect(page.getByRole('heading', { name: 'Léa', level: 1 })).toBeVisible();

  const card = goalCard(page, 'Lire');

  await expect(card.getByText('2 sur 2 pages aujourd’hui')).toBeVisible();

  await expect(card.getByText('1 jour de suite')).toBeVisible();

  await expect(card.getByRole('figure', { name: 'Cosse' })).toBeVisible();

  await expect(card.getByRole('button')).toHaveCount(0);

  await expect(page.getByText('Arrêter de ronfler')).toHaveCount(0);

  const sent = await page.request.get(page.url());

  const html = await sent.text();

  expect(html).toContain(publicId);

  expect(html).not.toContain(privateId);

  expect(html).not.toContain('Arrêter de ronfler');

  await db.update(goal).set({ visibility: 'private' }).where(eq(goal.id, publicId));

  await page.reload();

  await expect(page.getByText('Aucun objectif public')).toBeVisible();

  await expect(goalCard(page, 'Lire')).toHaveCount(0);
});

test('someone who is not a friend looks like an unknown user', async ({
  page,
  db,
  signedInUser,
}) => {
  const friendId = await insertFriend(db, signedInUser.id);

  await db.delete(friendship).where(eq(friendship.userId, signedInUser.id));

  for (const id of [friendId, crypto.randomUUID()]) {
    const response = await page.goto(`/amis/${id}`);

    expect(response?.status()).toBe(404);

    await expect(page.getByRole('heading', { name: 'Page introuvable' })).toBeVisible();

    await expect(page.getByText('Léa')).toHaveCount(0);
  }
});
