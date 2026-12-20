import { expect } from '@playwright/test';

import { dayFromNow, goalCard, open } from './fixtures';
import { test } from './friend-fixtures';
import { insertGroup, members } from './group-fixtures';

test('the goal page shows who has not chosen yet in January, until they keep the goal', async ({
  page,
  db,
  signedInUser,
  lea,
}) => {
  const startDate = `${Number(dayFromNow(0).slice(0, 4)) - 1}-12-01`;

  const { goalIds } = await insertGroup(db, [signedInUser, 'Zoé', lea], { startDate });

  await page.reload();

  await page.getByRole('button', { name: 'Garder : Pompes' }).click();

  await expect(goalCard(page, 'Pompes').getByText('0 sur 2 pompes')).toBeVisible();

  await open(page, `/objectifs/${goalIds[0]}`);

  await expect(members(page)).toContainText([
    'Toi0 sur 2 pompes',
    'Léan’a pas encore choisi',
    'Zoén’a pas encore choisi',
  ]);

  await expect(members(page).getByText(/sur 2 pompes/u)).toHaveCount(1);

  await open(lea.page, '/');

  await lea.page.getByRole('button', { name: 'Garder : Pompes' }).click();

  await expect(goalCard(lea.page, 'Pompes').getByText('0 sur 2 pompes')).toBeVisible();

  await expect(goalCard(lea.page, 'Pompes').getByText('0 sur 2 l’a fait')).toBeVisible();

  await page.reload();

  await expect(members(page)).toContainText([
    'Toi0 sur 2 pompes',
    'Léa0 sur 2 pompes',
    'Zoén’a pas encore choisi',
  ]);
});

test('the creator removes a member who has not chosen yet in January', async ({
  page,
  db,
  signedInUser,
  lea,
}) => {
  const year = Number(dayFromNow(0).slice(0, 4));

  const { goalIds } = await insertGroup(db, [signedInUser, lea, 'Zoé'], {
    startDate: `${year - 1}-12-01`,
  });

  await open(lea.page, '/');

  const leaBlock = lea.page.getByRole('region', { name: `Ton année ${year - 1} est finie` });

  await expect(leaBlock).toBeVisible();

  await page.reload();

  await page.getByRole('button', { name: 'Garder : Pompes' }).click();

  await expect(goalCard(page, 'Pompes').getByText('0 sur 2 pompes')).toBeVisible();

  await open(page, `/objectifs/${goalIds[0]}`);

  await page.getByRole('button', { name: 'Retirer Léa' }).click();

  await page.getByRole('button', { name: 'Oui, retirer' }).click();

  await expect(members(page)).toHaveCount(2);

  await lea.page.reload();

  await expect(lea.page.getByText('Aucun objectif')).toBeVisible();

  await expect(leaBlock).toBeHidden();
});
