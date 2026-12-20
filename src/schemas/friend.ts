import { z } from '@/lib/zod';

export const InvitationCodeSchema = z.object({ code: z.string() });

/** The invitation a visitor comes back to once signed in. */
export const InvitationSearchSchema = z.object({ invitation: z.uuid().optional() });

export const FriendIdSchema = z.object({ friendId: z.string() });
