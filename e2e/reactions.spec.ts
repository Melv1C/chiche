import { expect } from '@playwright/test';
import { eq } from 'drizzle-orm';

import { event } from '@/lib/db/event-schema';
import { goal } from '@/lib/db/goal-schema';

import { open } from './fixtures';
import { feed, insertGoal, test } from './friend-fixtures';

test('a tap adds a reaction, a second tap removes it, and the friend sees who reacted', async ({
  page,
  db,
  lea,
}) => {
  const goalId = await insertGoal(db, { userId: lea.id, title: 'Lire', visibility: 'public' });

  await db.insert(event).values({ goalId, kind: 'created', target: 2 });

  await open(page, '/amis');

  const clap = feed(page).getByRole('button', { name: '👏' });
  const laugh = feed(page).getByRole('button', { name: '😂' });

  const react = async (button: typeof clap) => {
    const isSaved = page.waitForResponse(response => response.request().method() === 'POST');

    await button.click();

    await isSaved;
  };

  await react(clap);

  await react(laugh);

  await expect(clap).toHaveText('👏 1');

  await react(laugh);

  await expect(laugh).toHaveText('😂');

  await page.reload();

  await expect(clap).toHaveText('👏 1');

  await expect(clap).toHaveAttribute('aria-pressed', 'true');

  await expect(laugh).toHaveAttribute('aria-pressed', 'false');

  await open(lea.page, '/amis');

  const received = lea.page.getByRole('region', { name: 'Ils ont réagi' }).getByRole('listitem');

  await expect(received).toContainText(['Tu promets : Lire, 2 pages par jour']);

  await expect(received).toContainText(['👏 Camille']);

  await expect(received).not.toContainText(['😂']);
});

test('the server refuses a reaction to an event the user can no longer see', async ({
  page,
  db,
  lea,
}) => {
  const goalId = await insertGoal(db, { userId: lea.id, title: 'Lire', visibility: 'public' });

  await db.insert(event).values({ goalId, kind: 'created', target: 2 });

  await open(page, '/amis');

  await db.update(goal).set({ visibility: 'private' }).where(eq(goal.id, goalId));

  const clap = feed(page).getByRole('button', { name: '👏' });

  await clap.click();

  await expect(feed(page).getByRole('alert')).toBeVisible();

  await expect(clap).toHaveText('👏');

  await db.update(goal).set({ visibility: 'public' }).where(eq(goal.id, goalId));

  await page.reload();

  await expect(clap).toHaveAttribute('aria-pressed', 'false');
});
