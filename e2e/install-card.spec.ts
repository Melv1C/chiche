import { devices, expect } from '@playwright/test';

import { open, test } from './fixtures';

test.use({ ...devices['iPhone 13'], defaultBrowserType: 'chromium' });

test('on an iPhone, the card lists the steps and stays hidden once closed', async ({ page }) => {
  const card = page.getByRole('region', { name: 'Mets-moi sur ton écran d’accueil.' });

  await expect(card.getByRole('listitem')).toHaveText([/Partager/u, /Sur l’écran d’accueil/u]);

  await card.getByRole('button', { name: 'Fermer' }).click();

  await expect(card).toBeHidden();

  await open(page, '/');

  await expect(page.getByRole('link', { name: 'Créer mon premier objectif' })).toBeVisible();

  await expect(card).toBeHidden();
});
