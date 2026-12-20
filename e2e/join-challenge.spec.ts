import { expect, type Page } from '@playwright/test';
import { eq } from 'drizzle-orm';

import { goalTarget } from '@/lib/db/goal-schema';

import { insertChallengeGroup, test } from './challenge-fixtures';
import { open, type Database } from './fixtures';
import { join, members } from './group-fixtures';

const targetsOf = async (db: Database, page: Page) =>
  db
    .select({ appliesFrom: goalTarget.appliesFrom, target: goalTarget.target })
    .from(goalTarget)
    .where(eq(goalTarget.goalId, page.url().split('/').at(-1) ?? ''))
    .orderBy(goalTarget.appliesFrom);

const read = async (reader: Page, path: string) => {
  const response = await reader.request.get(path);

  expect(response.ok()).toBe(true);

  return response.text();
};

for (const { rhythm, model, effort } of [
  { rhythm: 'Par jour', model: 'De plus en plus', effort: 'Aujourd’hui : 1 pompes.' },
  { rhythm: 'Par jour', model: 'Au hasard', effort: /^Aujourd’hui : \d+ pompes\.$/u },
  { rhythm: 'Par semaine', model: 'De plus en plus', effort: /pompes\.$/u },
  { rhythm: 'Par semaine', model: 'Au hasard', effort: /pompes\.$/u },
]) {
  test(`a group takes on the same challenge: ${rhythm}, ${model}`, async ({ page, db, zoe }) => {
    await open(page, '/defis/nouveau');

    await expect(page.getByRole('radio', { name: 'Seul' })).toBeChecked();

    await page.getByLabel('Ton défi').fill('Pompes');

    await page.getByLabel('Unité').fill('pompes');

    await page.getByRole('radio', { name: rhythm }).check();

    await page.getByRole('radio', { name: model }).check();

    await page.getByRole('radio', { name: 'En groupe' }).check();

    await expect(page.getByRole('radio', { name: 'Juste le groupe' })).toBeChecked();

    await page.getByRole('button', { name: 'Chiche !' }).click();

    const link = await page.getByLabel('Le lien du groupe').inputValue();

    await open(zoe.page, link);

    await expect(zoe.page.getByText(/^Pompes, du .+ au /u)).toBeVisible();

    await expect(zoe.page.getByText(effort)).toBeVisible();

    await join(zoe.page, link);

    await expect(members(zoe.page)).toContainText(['Toi', 'Camille']);

    const targets = await targetsOf(db, page);

    expect(targets.length).toBeGreaterThan(0);

    expect(await targetsOf(db, zoe.page)).toStrictEqual(targets);
  });
}

test('no response holds the target of a later day, on the join page and for every member', async ({
  page,
  db,
  signedInUser,
  zoe,
  browser,
}) => {
  const current = await insertChallengeGroup(db, signedInUser.id, {
    from: -1,
    length: 7,
    targets: [70_001, 70_002, 80_003, 80_004, 80_005, 80_006, 80_007],
  });

  const later = await insertChallengeGroup(db, signedInUser.id, {
    from: 1,
    length: 7,
    targets: [80_011, 80_012, 80_013, 80_014, 80_015, 80_016, 80_017],
  });

  const visitor = await browser.newPage();

  const invitations = [
    await read(visitor, current.link),
    await read(zoe.page, current.link),
    await read(visitor, later.link),
    await read(zoe.page, later.link),
  ];

  expect(invitations[0]).toContain('70002');

  const joined = [];

  for (const { link } of [current, later]) {
    await open(zoe.page, link);

    const response = zoe.page.waitForResponse(item => item.request().method() === 'POST');

    await zoe.page.getByRole('button', { name: 'Rejoindre' }).click();

    const answer = await response;

    joined.push(await answer.text());

    await expect(members(zoe.page)).toHaveCount(2);

    joined.push(await read(zoe.page, zoe.page.url()));
  }

  const shown = await Promise.all([
    read(page, '/'),
    read(zoe.page, '/'),
    read(page, `/objectifs/${current.goalId}`),
    read(page, `/objectifs/${later.goalId}`),
  ]);

  for (const body of [...invitations, ...joined, ...shown]) {
    expect(body).not.toMatch(/\b800[01]\d\b/u);
  }

  await visitor.close();
});
