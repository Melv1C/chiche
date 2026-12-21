/** The direction of a goal: at least its target, or with « less », at most its target. */
export type Direction = 'more' | 'less';

/** How much an amount is over the limit of an « Au plus » goal: 0 while it is held, and always 0 for another goal. */
export const excessOf = ({
  direction,
  amount,
  target,
}: {
  direction?: Direction;
  amount: number;
  target: number;
}) => (direction === 'less' ? Math.max(amount - target, 0) : 0);
