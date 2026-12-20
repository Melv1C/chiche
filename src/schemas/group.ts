import { z } from '@/lib/zod';

import { InvitationCodeSchema } from './friend';
import { GoalIdSchema, NewGoalSchema } from './goal';

export const JoinGroupSchema = InvitationCodeSchema.extend({
  visibility: NewGoalSchema.shape.visibility,
});

/** `goalId` is the creator's own goal, `memberGoalId` the one of the member to remove. */
export const RemoveMemberSchema = GoalIdSchema.extend({ memberGoalId: z.uuid() });
