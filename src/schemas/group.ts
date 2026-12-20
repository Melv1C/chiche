import { InvitationCodeSchema } from './friend';
import { NewGoalSchema } from './goal';

export const JoinGroupSchema = InvitationCodeSchema.extend({
  visibility: NewGoalSchema.shape.visibility,
});
