import { createIsomorphicFn } from '@tanstack/react-start';

import { env } from '@/lib/env/env';

export const SITE_NAME = 'Chiche';

export const SITE_DESCRIPTION = 'Tiens tes bonnes résolutions entre amis. Chiche ?';

export const pageTitle = (page: string) => `${page} - ${SITE_NAME}`;

/** The absolute address of the image that a link to Chiche shows in a messaging app. */
export const previewImage = createIsomorphicFn()
  .server(() => new URL('/og.png', env.BASE_URL).href)
  .client(() => new URL('/og.png', location.origin).href);
