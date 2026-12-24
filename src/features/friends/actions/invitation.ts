import { createServerFn } from '@tanstack/react-start';
import { getRequestHeaders } from '@tanstack/react-start/server';
import { and, eq } from 'drizzle-orm';

import { unlockBadges } from '@/features/badges/lib/unlock-badges';
import { findInviter } from '@/features/friends/lib/find-inviter';
import { groupToJoin } from '@/features/groups/lib/members';
import { requireUser } from '@/lib/auth/require-user';
import { auth } from '@/lib/auth/server-auth';
import { db } from '@/lib/db/db';
import { friendship } from '@/lib/db/friend-schema';
import { goalGroup } from '@/lib/db/group-schema';
import { InvitationCodeSchema } from '@/schemas/friend';

/** Who a link invites to befriend, or the group goal it invites to join, and where the visitor stands with them. Open to signed-out visitors. */
export const fetchInvitation = createServerFn({ method: 'GET' })
  .validator(InvitationCodeSchema)
  .handler(async ({ data: { code } }) => {
    const inviter = await findInviter(code);

    const session = await auth.api.getSession({ headers: getRequestHeaders() });

    if (!inviter) {
      const groups = await db.select().from(goalGroup).where(eq(goalGroup.code, code));

      const group = groups.at(0);

      if (!group) {
        return { status: 'unknown' as const };
      }

      const found = await groupToJoin(group.id, session?.user.id);

      return {
        status: 'group' as const,
        isSignedIn: session !== null,
        group: found.status === 'open' ? { ...found, targets: undefined } : found,
      };
    }

    const { name } = inviter;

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

/** Make the signed-in user and the link's owner friends. Returns the badges this unlocks for the user. Does nothing for an unknown link or one's own. */
export const acceptInvitation = createServerFn({ method: 'POST' })
  .validator(InvitationCodeSchema)
  .handler(async ({ data: { code } }) => {
    const { id: userId } = await requireUser();

    const inviter = await findInviter(code);

    if (!inviter || inviter.id === userId) {
      return [];
    }

    await db
      .insert(friendship)
      .values([
        { userId, friendId: inviter.id },
        { userId: inviter.id, friendId: userId },
      ])
      .onConflictDoNothing();

    return unlockBadges(userId);
  });
