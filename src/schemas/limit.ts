import { EditGoalSchema, SetDaySchema } from './goal';

/** The limit of an « Au plus » goal: 0 is one, an empty field is not. */
export const LimitSchema = SetDaySchema.shape.amount;

/** `EditGoalSchema` for an « Au plus » goal, whose target may be 0. */
export const EditLimitSchema = EditGoalSchema.extend({ target: LimitSchema.optional() });
