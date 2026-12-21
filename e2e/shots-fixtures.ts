import { type Page, expect } from '@playwright/test';

import { test } from './fixtures';

/** Save `page` as `.shots/<row>-before.png` or `-after.png`, once two frames in a row are the same. */
export const shoot = async (page: Page, row: string) => {
  await page.mouse.move(0, 0);

  await page.evaluate(async () => {
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }

    await document.fonts.ready;
  });

  const path = `.shots/${row}-${test.info().project.name}.png`;

  let frame = await page.screenshot({ path, animations: 'disabled' });

  await expect
    .poll(
      async () => {
        const previous = frame;

        frame = await page.screenshot({ path, animations: 'disabled' });

        return frame.equals(previous);
      },
      { intervals: [500] },
    )
    .toBe(true);
};
