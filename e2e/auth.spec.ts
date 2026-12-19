import { expect, test, type Page } from '@playwright/test';
import { createEmailVerificationToken } from 'better-auth/api';
import { eq } from 'drizzle-orm';

import { createDatabase } from '@/lib/db/client';
import { user, verification } from '@/lib/db/schema';
import { E2E_AUTH_SECRET } from '~/scripts/e2e-env';

const PASSWORD = 'un-mot-de-passe';
const NEW_PASSWORD = 'un-autre-mot-de-passe';

const open = async (page: Page, path: string) => {
  await page.goto(path);

  await page.locator('html[data-hydrated]').waitFor({ state: 'attached' });
};

const signIn = async (page: Page, email: string, password: string) => {
  await open(page, '/connexion');

  await page.getByLabel('E-mail').fill(email);

  await page.getByLabel('Mot de passe', { exact: true }).fill(password);

  await page.getByRole('button', { name: 'Se connecter' }).click();
};

test('a visitor signs up, confirms their address, then resets their password', async ({
  page,
}, testInfo) => {
  const db = createDatabase(String(testInfo.config.metadata.databaseUrl));
  const email = `camille-${Date.now()}@example.com`;

  await open(page, '/');

  await expect(page).toHaveURL(/\/connexion$/u);

  await page.getByRole('link', { name: 'Créer un compte' }).click();

  await page.getByLabel('Prénom').fill('Camille');

  await page.getByLabel('E-mail').fill(email);

  await page.getByLabel('Mot de passe', { exact: true }).fill(PASSWORD);

  await page.getByRole('button', { name: 'Créer mon compte' }).click();

  await expect(page.getByText(`On a envoyé un lien de confirmation à ${email}.`)).toBeVisible();

  await signIn(page, email, PASSWORD);

  await expect(page.getByText(`On a envoyé un lien de confirmation à ${email}.`)).toBeVisible();

  const [{ id }] = await db.select({ id: user.id }).from(user).where(eq(user.email, email));

  const token = await createEmailVerificationToken(E2E_AUTH_SECRET, email, undefined, 3600, {
    userId: id,
  });

  await open(page, `/api/auth/verify-email?token=${token}&callbackURL=%2F`);

  await expect(page.getByRole('heading', { name: 'Salut Camille' })).toBeVisible();

  await page.getByRole('button', { name: 'Se déconnecter' }).click();

  await expect(page).toHaveURL(/\/connexion$/u);

  await page.getByRole('link', { name: 'Mot de passe oublié ?' }).click();

  await expect(page.getByRole('heading', { name: 'Mot de passe oublié' })).toBeVisible();

  await page.getByLabel('E-mail').fill(email);

  await page.getByRole('button', { name: 'Envoyer le lien' }).click();

  await expect(page.getByText('tu vas recevoir un e-mail')).toBeVisible();

  const [{ identifier }] = await db
    .select({ identifier: verification.identifier })
    .from(verification)
    .where(eq(verification.value, id));

  await open(
    page,
    `/api/auth/reset-password/${identifier.replace('reset-password:', '')}?callbackURL=%2Freinitialiser-mot-de-passe`,
  );

  await page.getByLabel('Nouveau mot de passe').fill(NEW_PASSWORD);

  await page.getByRole('button', { name: 'Changer le mot de passe' }).click();

  await expect(page).toHaveURL(/\/connexion$/u);

  await signIn(page, email, PASSWORD);

  await expect(page.getByText('E-mail ou mot de passe incorrect')).toBeVisible();

  await signIn(page, email, NEW_PASSWORD);

  await expect(page.getByRole('heading', { name: 'Salut Camille' })).toBeVisible();

  await db.$client.end();
});

test('a wrong reset link asks for a new one', async ({ page }) => {
  await open(
    page,
    '/api/auth/reset-password/un-mauvais-jeton?callbackURL=%2Freinitialiser-mot-de-passe',
  );

  await expect(page.getByText('Ce lien n’est plus valable.')).toBeVisible();
});
