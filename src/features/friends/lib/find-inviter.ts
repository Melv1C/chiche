import '@tanstack/react-start/server-only';
import { eq } from 'drizzle-orm';

import { db } from '@/lib/db/db';
import { invitation } from '@/lib/db/friend-schema';
import { user } from '@/lib/db/schema';

/** The user whose current link carries `code`, if any. */
export const findInviter = async (code: string) => {
  const rows = await db
    .select({ id: user.id, name: user.name })
    .from(invitation)
    .innerJoin(user, eq(user.id, invitation.userId))
    .where(eq(invitation.code, code));

  return rows.at(0);
};
