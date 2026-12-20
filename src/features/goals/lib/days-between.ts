import { addDays } from './season';

/** Every day from `first` to `last`, both included. */
export const daysBetween = (first: string, last: string) =>
  Array.from({ length: (Date.parse(last) - Date.parse(first)) / 86_400_000 + 1 }, (_, index) =>
    addDays(first, index),
  );
