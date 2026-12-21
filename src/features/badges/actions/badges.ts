import { createServerFn } from '@tanstack/react-start';
import { eq } from 'drizzle-orm';

import { BADGES } from '@/features/badges/lib/badges';
import { unlockBadges } from '@/features/badges/lib/unlock-badges';
import { requireUser } from '@/lib/auth/require-user';
import { badge } from '@/lib/db/badge-schema';
import { db } from '@/lib/db/db';

/** The signed-in user's badges and the ones to get. Of the locked secret ones, only their number. */
export const fetchBadges = createServerFn({ method: 'GET' }).handler(async () => {
  const { id: userId } = await requireUser();

  const rows = await db.select({ id: badge.badge }).from(badge).where(eq(badge.userId, userId));

  const ids = new Set(rows.map(({ id }) => id));

  const badges = BADGES.filter(({ id, isSecret }) => ids.has(id) || isSecret !== true).map(
    ({ id, name, mark, description }) => ({
      id,
      name,
      mark,
      description,
      isUnlocked: ids.has(id),
    }),
  );

  return {
    unlocked: badges.filter(({ isUnlocked }) => isUnlocked),
    locked: badges.filter(({ isUnlocked }) => !isUnlocked),
    secretsLeft: BADGES.length - badges.length,
  };
});

/** Unlock the badges that time alone has earned, such as a week under a limit. Returns the new ones. */
export const checkBadges = createServerFn({ method: 'GET' }).handler(async () => {
  const { id: userId } = await requireUser();

  return unlockBadges(userId);
});
