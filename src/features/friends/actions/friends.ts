import { createServerFn } from '@tanstack/react-start';
import { and, eq, or } from 'drizzle-orm';

import { requireUser } from '@/lib/auth/require-user';
import { db } from '@/lib/db/db';
import { friendship, invitation } from '@/lib/db/friend-schema';
import { user } from '@/lib/db/schema';
import { env } from '@/lib/env/env';
import { FriendIdSchema } from '@/schemas/friend';

/** The signed-in user's friends and personal link, created on the first visit. */
export const fetchFriends = createServerFn({ method: 'GET' }).handler(async () => {
  const { id: userId } = await requireUser();

  await db
    .insert(invitation)
    .values({ userId, code: crypto.randomUUID() })
    .onConflictDoNothing({ target: invitation.userId });

  const [{ code }] = await db
    .select({ code: invitation.code })
    .from(invitation)
    .where(eq(invitation.userId, userId));

  const friends = await db
    .select({ id: user.id, name: user.name })
    .from(friendship)
    .innerJoin(user, eq(user.id, friendship.friendId))
    .where(eq(friendship.userId, userId))
    .orderBy(user.name, user.id);

  return { link: new URL(`/invitation/${code}`, env.BASE_URL).href, friends };
});

/** Give the signed-in user a new link. The old one stops working. */
export const replaceLink = createServerFn({ method: 'POST' }).handler(async () => {
  const { id: userId } = await requireUser();

  await db
    .update(invitation)
    .set({ code: crypto.randomUUID() })
    .where(eq(invitation.userId, userId));
});

/** End a friendship on both sides. */
export const removeFriend = createServerFn({ method: 'POST' })
  .validator(FriendIdSchema)
  .handler(async ({ data: { friendId } }) => {
    const { id: userId } = await requireUser();

    const mine = and(eq(friendship.userId, userId), eq(friendship.friendId, friendId));
    const theirs = and(eq(friendship.userId, friendId), eq(friendship.friendId, userId));

    await db.delete(friendship).where(or(mine, theirs));
  });
