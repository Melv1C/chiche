import { test as base, type Page } from '@playwright/test';
import { createEmailVerificationToken } from 'better-auth/api';

import { brusselsDay } from '@/features/goals/lib/season';
import { createDatabase } from '@/lib/db/client';
import { user } from '@/lib/db/schema';
import { E2E_AUTH_SECRET } from '~/scripts/e2e-env';

export type Database = ReturnType<typeof createDatabase>;

export const open = async (page: Page, path: string) => {
  await page.goto(path);

  await page.locator('html[data-hydrated]').waitFor({ state: 'attached' });
};

export const dayFromNow = (days: number) => brusselsDay(new Date(Date.now() + days * 86_400_000));

export const goalCard = (page: Page, title: string) =>
  page.getByRole('listitem').filter({ has: page.getByRole('heading', { name: title }) });

export const undoButton = (page: Page) => page.getByRole('button', { name: 'Annuler' });

/** Where a goal stands, on its own page. */
export const progress = (page: Page) => page.getByRole('region', { name: 'Progression' });

/** The days to correct, on the page of a goal. */
export const dayRows = (page: Page) =>
  page.getByRole('list', { name: 'Derniers jours' }).getByRole('listitem');

/** Go from the home page to the page of a goal. */
export const openGoal = async (page: Page, title: string) => {
  await goalCard(page, title).getByRole('link', { name: title }).click();

  await progress(page).waitFor();
};

/** Create a user, then sign them in on `page` with the link that confirms their address. Waits for the badge check of the home page, which must not see the data that the test adds next. */
export const signInAsNewUser = async (page: Page, db: Database, name = 'Camille') => {
  const id = crypto.randomUUID();
  const email = `${id}@example.com`;

  await db.insert(user).values({ id, name, email });

  const token = await createEmailVerificationToken(E2E_AUTH_SECRET, email);

  const checkingBadges = page.waitForResponse('**/_serverFn/**');

  await open(page, `/api/auth/verify-email?token=${token}&callbackURL=%2F`);

  await checkingBadges;

  return { id };
};

/** A test whose `page` starts on the home page, signed in as a new confirmed user. */
export const test = base.extend<{ db: Database; signedInUser: { id: string } }>({
  // oxlint-disable-next-line eslint/no-empty-pattern
  db: async ({}, provide, testInfo) => {
    const db = createDatabase(String(testInfo.config.metadata.databaseUrl));

    await provide(db);

    await db.$client.end();
  },
  signedInUser: [
    async ({ page, db }, provide) => {
      await provide(await signInAsNewUser(page, db));
    },
    { auto: true },
  ],
});
