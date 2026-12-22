import { expect, type Locator } from '@playwright/test';
import { eq } from 'drizzle-orm';

import { goal, goalTarget } from '@/lib/db/goal-schema';

import { goalCard, openGoal, progress, undoButton } from './fixtures';
import { insertGoal, test } from './friend-fixtures';

test('the page of a goal ends up with what a slow save changed', async ({
  page,
  db,
  signedInUser,
}) => {
  await insertGoal(db, { userId: signedInUser.id, title: 'Lire', visibility: 'private' });

  await page.reload();

  await page.getByRole('button', { name: 'Continuer' }).click();

  const openDuring = async (button: Locator, before: string, after: string) => {
    const { promise: isOpen, resolve: letSave } = Promise.withResolvers<undefined>();

    await page.route('**/_serverFn/**', async route => {
      if (route.request().method() === 'POST') {
        await isOpen;
      }

      await route.continue();
    });

    await button.click();

    await openGoal(page, 'Lire');

    await expect(progress(page).getByText(before)).toBeVisible();

    letSave(undefined);

    await expect(progress(page).getByText(after)).toBeVisible();
  };

  const add = goalCard(page, 'Lire').getByRole('button', { name: '+1' });

  await openDuring(add, '0 sur 2 pages', '1 sur 2 pages');

  await page.getByRole('link', { name: 'Objectifs' }).click();

  await add.click();

  await page.getByRole('button', { name: 'Continuer' }).click();

  await expect(undoButton(page)).toBeEnabled();

  await openDuring(undoButton(page), '2 sur 2 pages', '1 sur 2 pages');
});

test('a tap during the reload that follows a save counts once', async ({
  page,
  db,
  signedInUser,
}) => {
  const goalId = await insertGoal(db, {
    userId: signedInUser.id,
    title: 'Lire',
    visibility: 'private',
  });

  await db.update(goalTarget).set({ target: 5 }).where(eq(goalTarget.goalId, goalId));

  await page.reload();

  const { promise: isReloading, resolve: startReload } = Promise.withResolvers<undefined>();
  const { promise: canReload, resolve: letReload } = Promise.withResolvers<undefined>();
  const { promise: canSave, resolve: letSave } = Promise.withResolvers<undefined>();

  const add = page.getByRole('button', { name: '+1' });

  await page.getByRole('button', { name: 'Continuer' }).click();

  await page.route('**/_serverFn/**', async route => {
    if (route.request().method() === 'GET') {
      startReload(undefined);

      await canReload;
    }

    await route.continue();
  });

  await add.click();

  await isReloading;

  await page.route('**/_serverFn/**', async route => {
    if (route.request().method() === 'POST') {
      await canSave;
    }

    await route.fallback();
  });

  await add.click();

  await db.update(goal).set({ title: 'Relire' }).where(eq(goal.id, goalId));

  letReload(undefined);

  await expect(goalCard(page, 'Relire').getByText('2 sur 5 pages')).toBeVisible();

  letSave(undefined);

  await expect(undoButton(page)).toBeEnabled();

  await expect(goalCard(page, 'Relire').getByText('2 sur 5 pages')).toBeVisible();
});
