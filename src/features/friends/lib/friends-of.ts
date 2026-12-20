import '@tanstack/react-start/server-only';
import { eq, type AnyColumn } from 'drizzle-orm';

import { db } from '@/lib/db/db';
import { friendship } from '@/lib/db/friend-schema';

/** A subquery of the ids of a user's friends. */
export const friendsOf = (userId: string | AnyColumn) =>
  db.select({ id: friendship.friendId }).from(friendship).where(eq(friendship.userId, userId));
