import { createServerFn } from '@tanstack/react-start';
import { getRequestHeaders } from '@tanstack/react-start/server';
import { and, eq } from 'drizzle-orm';

import { findInviter } from '@/features/friends/lib/find-inviter';
import { requireUser } from '@/lib/auth/require-user';
import { auth } from '@/lib/auth/server-auth';
import { db } from '@/lib/db/db';
import { friendship } from '@/lib/db/friend-schema';
import { InvitationCodeSchema } from '@/schemas/friend';

/** Who a link invites to befriend, and where the visitor stands with them. Open to signed-out visitors. */
export const fetchInvitation = createServerFn({ method: 'GET' })
  .validator(InvitationCodeSchema)
  .handler(async ({ data: { code } }) => {
    const inviter = await findInviter(code);

    if (!inviter) {
      return { status: 'unknown' as const };
    }

    const { name } = inviter;

    const session = await auth.api.getSession({ headers: getRequestHeaders() });

    if (!session) {
      return { status: 'signed-out' as const, name };
    }

    if (session.user.id === inviter.id) {
      return { status: 'own' as const };
    }

    const friends = await db
      .select()
      .from(friendship)
      .where(and(eq(friendship.userId, session.user.id), eq(friendship.friendId, inviter.id)));

    return { status: friends.length > 0 ? ('friend' as const) : ('open' as const), name };
  });

/** Make the signed-in user and the link's owner friends. Does nothing for an unknown link or one's own. */
export const acceptInvitation = createServerFn({ method: 'POST' })
  .validator(InvitationCodeSchema)
  .handler(async ({ data: { code } }) => {
    const { id: userId } = await requireUser();

    const inviter = await findInviter(code);

    if (!inviter || inviter.id === userId) {
      return;
    }

    await db
      .insert(friendship)
      .values([
        { userId, friendId: inviter.id },
        { userId: inviter.id, friendId: userId },
      ])
      .onConflictDoNothing();
  });
