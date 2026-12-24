import { expect, type Page } from '@playwright/test';
import { createEmailVerificationToken } from 'better-auth/api';

import { E2E_AUTH_SECRET } from '~/scripts/e2e-env';

import { open, signInAsNewUser, test } from './fixtures';

const PASSWORD = 'un-mot-de-passe';

const readLink = async (page: Page) => {
  await open(page, '/amis');

  return page.getByLabel('Ton lien').inputValue();
};

const friends = (page: Page) => page.getByRole('region', { name: 'Tes amis' });

const friendBadge = (page: Page) =>
  page.getByRole('region', { name: 'Nouveaux badges' }).getByText('Tu as des amis, toi ?');

test('two users become friends through a link, then one ends it', async ({ page, db, browser }) => {
  const leaPage = await browser.newPage();

  await signInAsNewUser(leaPage, db, 'Léa');

  const link = await readLink(page);

  await expect(page.getByRole('img', { name: 'QR code' })).toBeVisible();

  await open(page, link);

  await expect(page.getByRole('heading', { name: 'C’est ton propre lien' })).toBeVisible();

  await open(leaPage, link);

  await expect(leaPage.getByRole('heading', { name: 'Camille te défie' })).toBeVisible();

  await open(page, '/amis');

  await expect(friends(page).getByRole('listitem')).toHaveCount(0);

  await leaPage.getByRole('button', { name: 'Devenir amis' }).click();

  await expect(leaPage.getByRole('heading', { name: 'Camille et toi êtes amis' })).toBeVisible();

  await expect(friendBadge(leaPage)).toBeVisible();

  await open(page, '/');

  await expect(friendBadge(page)).toBeVisible();

  await open(leaPage, link);

  await expect(leaPage.getByRole('heading', { name: 'Camille et toi êtes amis' })).toBeVisible();

  await leaPage.getByRole('link', { name: 'Voir mes amis' }).click();

  await expect(friends(leaPage).getByRole('listitem').filter({ hasText: 'Camille' })).toBeVisible();

  await open(page, '/amis');

  await page.getByRole('button', { name: 'Retirer Léa' }).click();

  await expect(friends(page).getByRole('listitem').filter({ hasText: 'Léa' })).toBeVisible();

  await page.getByRole('button', { name: 'Oui, retirer' }).click();

  await expect(friends(page).getByRole('listitem')).toHaveCount(0);

  await open(leaPage, '/amis');

  await expect(friends(leaPage).getByRole('listitem')).toHaveCount(0);

  await leaPage.getByRole('link', { name: 'Badges' }).click();

  await expect(
    leaPage
      .getByRole('region', { name: 'Débloqués' })
      .getByRole('heading', { name: 'Tu as des amis, toi ?' }),
  ).toBeVisible();

  await leaPage.close();
});

test('a replaced link stops working, and current friends stay', async ({ page, db, browser }) => {
  const leaPage = await browser.newPage();

  await signInAsNewUser(leaPage, db, 'Léa');

  const oldLink = await readLink(page);

  await open(leaPage, oldLink);

  await leaPage.getByRole('button', { name: 'Devenir amis' }).click();

  await expect(leaPage.getByRole('heading', { name: 'Camille et toi êtes amis' })).toBeVisible();

  await open(page, '/amis');

  await page.getByRole('button', { name: 'Remplacer mon lien' }).click();

  await page.getByRole('button', { name: 'Oui, remplacer' }).click();

  await expect(page.getByLabel('Ton lien')).not.toHaveValue(oldLink);

  await expect(friends(page).getByRole('listitem').filter({ hasText: 'Léa' })).toBeVisible();

  await open(leaPage, oldLink);

  await expect(leaPage.getByRole('heading', { name: 'Ce lien ne mène à personne' })).toBeVisible();

  await open(leaPage, await page.getByLabel('Ton lien').inputValue());

  await expect(leaPage.getByRole('heading', { name: 'Camille et toi êtes amis' })).toBeVisible();

  await leaPage.close();
});

test('a visitor comes back to the invitation after they sign up, then after they sign in', async ({
  page,
  browser,
}) => {
  const link = await readLink(page);

  const email = `lea-${crypto.randomUUID()}@example.com`;

  const visitorPage = await browser.newPage();

  const invitation = visitorPage.getByRole('heading', { name: 'Camille te défie' });

  await open(visitorPage, link);

  await expect(invitation).toBeVisible();

  await visitorPage.getByRole('link', { name: 'J’ai déjà un compte' }).click();

  await visitorPage.getByRole('link', { name: 'Créer un compte' }).click();

  await visitorPage.getByLabel('Prénom').fill('Léa');

  await visitorPage.getByLabel('E-mail').fill(email);

  await visitorPage.getByLabel('Mot de passe', { exact: true }).fill(PASSWORD);

  const signingUp = visitorPage.waitForRequest('**/api/auth/sign-up/email');

  await visitorPage.getByRole('button', { name: 'Créer mon compte' }).click();

  const signUp = await signingUp;

  const { callbackURL } = signUp.postDataJSON() as { callbackURL: string };

  await expect(visitorPage.getByText('On a envoyé un lien de confirmation')).toBeVisible();

  const token = await createEmailVerificationToken(E2E_AUTH_SECRET, email);

  await open(
    visitorPage,
    `/api/auth/verify-email?token=${token}&callbackURL=${encodeURIComponent(callbackURL)}`,
  );

  await expect(visitorPage.getByRole('button', { name: 'Devenir amis' })).toBeVisible();

  await visitorPage.context().clearCookies();

  await open(visitorPage, link);

  await visitorPage.getByRole('link', { name: 'J’ai déjà un compte' }).click();

  await visitorPage.getByLabel('E-mail').fill(email);

  await visitorPage.getByLabel('Mot de passe', { exact: true }).fill(PASSWORD);

  await visitorPage.getByRole('button', { name: 'Se connecter' }).click();

  await expect(invitation).toBeVisible();

  await expect(visitorPage.getByRole('button', { name: 'Devenir amis' })).toBeVisible();

  await visitorPage.close();
});
