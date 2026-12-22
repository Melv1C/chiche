import { expect } from '@playwright/test';

import { insertChallenge } from './challenge-fixtures';
import { open } from './fixtures';
import { feed, test } from './friend-fixtures';

test('a user corrects a finished challenge from its summary, earns the badge, then closes it for good', async ({
  page,
  db,
  signedInUser,
}) => {
  await insertChallenge(db, signedInUser.id, {
    from: -7,
    length: 7,
    targets: [1, 2, 0, 4, 5, 6, 7],
    done: [0, 1, 3, 4, 5],
  });

  await page.reload();

  const summary = page.getByRole('region', { name: 'Défi terminé : Pompes' });

  await expect(summary.getByText('5 jours sur 6')).toBeVisible();

  await expect(summary.getByText('Presque. Le mot préféré de ceux qui ratent.')).toBeVisible();

  await page.getByRole('button', { name: 'Continuer' }).click();

  await page.getByRole('link', { name: 'Badges' }).click();

  await expect(
    page
      .getByRole('region', { name: 'À débloquer' })
      .getByText('Termine un défi sans rien manquer.'),
  ).toBeVisible();

  await open(page, '/');

  await summary.getByRole('link', { name: 'Corriger un oubli' }).click();

  const lastDay = page.getByRole('listitem').first();

  await lastDay.getByRole('button', { name: 'Modifier' }).click();

  await lastDay.getByRole('spinbutton').fill('7');

  await lastDay.getByRole('button', { name: 'Enregistrer' }).click();

  const announcement = page.getByRole('region', { name: 'Nouveaux badges' });

  await expect(announcement.getByText('Défi relevé')).toBeVisible();

  await announcement.getByRole('button', { name: 'Continuer' }).click();

  await page.getByRole('link', { name: 'Objectifs' }).click();

  await expect(summary.getByText('6 jours sur 6')).toBeVisible();

  await expect(summary.getByText('Tout. Tu as tout fait. Je vérifie encore.')).toBeVisible();

  await summary.getByRole('button', { name: 'Fermer' }).click();

  await expect(page.getByRole('link', { name: 'Créer mon premier objectif' })).toBeVisible();

  await page.reload();

  await expect(page.getByRole('link', { name: 'Créer mon premier objectif' })).toBeVisible();

  await expect(summary).toHaveCount(0);
});

test('friends see the final score of a public challenge once its corrections are over', async ({
  page,
  db,
  lea,
}) => {
  const ended = { from: -13, length: 7, done: [0, 1, 2], visibility: 'public' as const };

  await insertChallenge(db, lea.id, { ...ended, from: -14 });

  await insertChallenge(db, lea.id, ended);

  await insertChallenge(db, lea.id, { ...ended, from: -14, visibility: 'private' });

  await open(page, '/amis');

  const event = feed(page).getByText('Léa a fini son défi : Pompes, 3 jours sur 7');

  await expect(event).toHaveCount(1);

  await Promise.all([page.request.get('/amis'), lea.page.request.get('/amis')]);

  await page.reload();

  await expect(event).toHaveCount(1);

  await open(lea.page, '/');

  await expect(
    lea.page.getByRole('region', { name: 'Défi terminé : Pompes' }).getByRole('link'),
  ).toHaveCount(1);
});
