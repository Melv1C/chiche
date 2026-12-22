import { expect, type Locator } from '@playwright/test';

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
