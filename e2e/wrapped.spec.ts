import { expect, type Page } from '@playwright/test';

import { daysBetween } from '@/features/goals/lib/days-between';
import { addDays } from '@/features/goals/lib/season';
import { lastDayOf, pastMonth } from '@/features/wrapped/lib/summary';
import { entry, goal, goalTarget } from '@/lib/db/goal-schema';

import { dayFromNow, open, test, type Database } from './fixtures';
import { insertLimit } from './limit-fixtures';

const month = pastMonth(dayFromNow(0));
const length = Number(lastDayOf(month).slice(8));

const insertPastGoal = async (
  db: Database,
  userId: string,
  {
    title,
    done,
    visibility = 'public',
  }: { title: string; done: number; visibility?: 'private' | 'public' },
) => {
  const [{ goalId }] = await db
    .insert(goal)
    .values({ userId, title, unit: 'pages', rhythm: 'daily', visibility, startDate: month })
    .returning({ goalId: goal.id });

  await db.insert(goalTarget).values({ goalId, appliesFrom: month, target: 2 });

  if (done > 0) {
    await db
      .insert(entry)
      .values(
        daysBetween(month, addDays(month, done - 1)).map(day => ({ goalId, day, amount: 2 })),
      );
  }

  return goalId;
};

const card = (page: Page) => page.getByRole('region', { name: /^Ton bilan d.+ est prêt$/u });
const image = (page: Page) => page.getByRole('img', { name: /^Camille, bilan d/u });

const fakeShare = async (page: Page) =>
  page.addInitScript(() => {
    const shared: string[] = [];

    Object.assign(globalThis, { shared });

    Object.assign(navigator, {
      canShare: () => true,
      share: async ({ files }: { files: File[] }) => {
        const { width, height } = await createImageBitmap(files[0]);

        shared.push(`${files[0].type} ${width}x${height}`);
      },
    });
  });

test('a user shares the wrapped of their public goals, corrected, then closes its card everywhere', async ({
  page,
  db,
  signedInUser,
}) => {
  const goalId = await insertPastGoal(db, signedInUser.id, { title: 'Lire', done: 5 });

  await fakeShare(page);

  await open(page, '/');

  await expect(card(page).getByText(`5 jours actifs sur ${length}.`)).toBeVisible();

  await card(page).getByRole('link', { name: 'Voir mon bilan' }).click();

  await expect(image(page)).toHaveAccessibleName(
    new RegExp(
      `5 jours actifs sur ${length}\\. .+ Meilleure série : 5 jours de suite\\. Lire : 5 jours sur ${length}\\.$`,
      'u',
    ),
  );

  await page.getByRole('button', { name: 'Partager' }).click();

  await expect
    .poll(async () => page.evaluate(() => (globalThis as unknown as { shared: string[] }).shared))
    .toStrictEqual(['image/png 1080x1350']);

  await db.insert(entry).values({ goalId, day: addDays(month, 5), amount: 2 });

  await page.getByRole('link', { name: 'Retour à mes objectifs' }).click();

  await card(page).getByRole('link', { name: 'Voir mon bilan' }).click();

  await expect(image(page)).toHaveAccessibleName(/6 jours actifs/u);

  await page.getByRole('link', { name: 'Retour à mes objectifs' }).click();

  await card(page).getByRole('button', { name: 'Fermer' }).click();

  await expect(card(page)).toHaveCount(0);

  await page.reload();

  await expect(page.getByRole('link', { name: 'Ajouter un objectif' })).toBeVisible();

  await expect(card(page)).toHaveCount(0);
});

test('a user with private goals saves a complete image, and shares one without them', async ({
  page,
  db,
  signedInUser,
}) => {
  const complete = page.getByRole('region', { name: 'Rien que pour toi' });
  const toShare = page.getByRole('region', { name: 'À partager' });

  await insertPastGoal(db, signedInUser.id, { title: 'Dormir', done: 9, visibility: 'private' });

  await fakeShare(page);

  await open(page, '/');

  await expect(card(page).getByText(`9 jours actifs sur ${length}.`)).toBeVisible();

  await card(page).getByRole('link', { name: 'Voir mon bilan' }).click();

  await expect(complete.getByRole('img')).toBeVisible();

  await expect(toShare).toHaveCount(0);

  await insertPastGoal(db, signedInUser.id, { title: 'Lire', done: 5 });

  await page.reload();

  await expect(complete.getByRole('img')).toHaveAccessibleName(
    new RegExp(
      `Rien que pour toi\\. 9 jours actifs .+ : 9 jours de suite\\. Dormir : 9 .+ Lire : 5 jours sur ${length}\\.$`,
      'u',
    ),
  );

  await expect(toShare.getByRole('img')).toHaveAccessibleName(
    new RegExp(
      `^Camille, bilan d\\D+ \\d{4}\\. 5 jours actifs [^:]+ : 5 jours de suite\\. Lire : 5 jours sur ${length}\\.$`,
      'u',
    ),
  );

  await expect(toShare.getByRole('button', { name: 'Partager' })).toBeVisible();

  await expect(complete.getByRole('button')).toHaveCount(0);

  const download = page.waitForEvent('download');

  await complete.getByRole('link', { name: 'Enregistrer', exact: true }).click();

  const saved = await download;

  expect(saved.suggestedFilename()).toBe(`chiche-${month.slice(0, 7)}-complet.png`);
});

test('without file sharing, the image is saved, and an empty month is mocked', async ({
  page,
  db,
  signedInUser,
}) => {
  await insertPastGoal(db, signedInUser.id, { title: 'Lire', done: 0 });

  await page.addInitScript(() => {
    Object.assign(navigator, { canShare: () => false });
  });

  await open(page, '/');

  await expect(
    card(page).getByText(`0 jour actif sur ${length}. Au moins, c’est régulier.`),
  ).toBeVisible();

  await card(page).getByRole('link', { name: 'Voir mon bilan' }).click();

  await expect(image(page)).toHaveAccessibleName(/0 jour actif .+ Au moins, c’est régulier\./u);

  const download = page.waitForEvent('download');

  await page.getByRole('link', { name: 'Enregistrer l’image' }).click();

  const saved = await download;

  expect(saved.suggestedFilename()).toBe(`chiche-${month.slice(0, 7)}.png`);
});

test('a user with limits only sees the held days, and a private goal changes only the complete image', async ({
  page,
  db,
  signedInUser,
}) => {
  const toShare = page.getByRole('region', { name: 'À partager' });
  const complete = page.getByRole('region', { name: 'Rien que pour toi' });

  const goalId = await insertLimit(
    db,
    { userId: signedInUser.id, rhythm: 'daily', startDate: month },
    2,
  );

  await db.insert(entry).values([
    { goalId, day: month, amount: 3 },
    { goalId, day: addDays(month, 1), amount: 2 },
  ]);

  await open(page, '/');

  await expect(card(page).getByText(`${length - 1} jours tenus sur ${length}.`)).toBeVisible();

  await insertPastGoal(db, signedInUser.id, { title: 'Dormir', done: 9, visibility: 'private' });

  await page.reload();

  await expect(card(page).getByText(`9 jours actifs sur ${length}.`)).toBeVisible();

  await card(page).getByRole('link', { name: 'Voir mon bilan' }).click();

  await expect(toShare.getByRole('img')).toHaveAccessibleName(
    new RegExp(
      `\\d{4}\\. ${length - 1} jours tenus sur ${length}\\. [^:]+ : ${length - 1} jours de suite\\. Alcool : ${length - 1} jours sur ${length}\\.$`,
      'u',
    ),
  );

  await expect(complete.getByRole('img')).toHaveAccessibleName(
    new RegExp(`9 jours actifs sur ${length}\\. .+ Alcool : .+ Dormir : `, 'u'),
  );
});
