import { expect, type APIRequestContext } from '@playwright/test';

import { longDate } from '@/features/goals/lib/target-label';
import { invitation } from '@/lib/db/friend-schema';

import { dayFromNow, test } from './fixtures';
import { insertGroup } from './group-fixtures';

const readPreview = async (request: APIRequestContext, path: string) => {
  const response = await request.get(path);

  const html = await response.text();

  const tag = (key: string) =>
    new RegExp(`<meta (?:property|name)="${key}" content="(?<content>[^"]*)"`, 'u').exec(html)
      ?.groups?.content;

  return {
    tab: /<title>(?<tab>[^<]*)<\/title>/u.exec(html)?.groups?.tab,
    title: tag('og:title'),
    description: tag('og:description'),
    image: tag('og:image'),
    card: tag('twitter:card'),
  };
};

test('every page shows the mascot in a large image', async ({ request }) => {
  const preview = await readPreview(request, '/connexion');

  expect(preview).toMatchObject({
    title: 'Chiche',
    description: 'Tiens tes bonnes résolutions entre amis. Chiche ?',
    card: 'summary_large_image',
  });

  expect(preview.image).toMatch(/^https?:\/\/.+\/og\.png$/u);

  const image = await request.get(String(preview.image));

  expect(image.status()).toBe(200);
  expect(image.headers()['content-type']).toBe('image/png');
});

test('a friend’s link says who invites', async ({ request, db, signedInUser }) => {
  const code = crypto.randomUUID();

  await db.insert(invitation).values({ userId: signedInUser.id, code });

  expect(await readPreview(request, `/invitation/${code}`)).toMatchObject({
    tab: 'Invitation - Chiche',
    title: 'Camille te défie',
    description: 'Rejoins-moi sur Chiche pour tenir nos résolutions. Chiche ?',
  });
});

test('a group’s link says who invites and to what', async ({ request, db }) => {
  const { link } = await insertGroup(db, ['Nora']);

  expect(await readPreview(request, link)).toMatchObject({
    title: 'Nora te défie : Pompes',
    description: '2 pompes par jour, à plusieurs. Chiche ?',
  });
});

test('a challenge’s link gives its dates', async ({ request, db }) => {
  const startDate = dayFromNow(2);
  const endDate = dayFromNow(9);

  const { link } = await insertGroup(db, ['Nora'], { startDate, endDate });

  expect(await readPreview(request, link)).toMatchObject({
    title: 'Nora te défie : Pompes',
    description: `Du ${longDate(startDate)} au ${longDate(endDate)}, à plusieurs. Chiche ?`,
  });
});

test('an unknown link names nobody', async ({ request }) => {
  expect(await readPreview(request, `/invitation/${crypto.randomUUID()}`)).toMatchObject({
    tab: 'Invitation - Chiche',
    title: 'Chiche',
    description: 'Tiens tes bonnes résolutions entre amis. Chiche ?',
  });
});
