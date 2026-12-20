import { UNEXPECTED_ERROR } from '@/features/auth/lib/messages';

/** Says that an action failed, next to its button. */
export function Failure() {
  return (
    <p role="alert" className="text-sm text-destructive">
      {UNEXPECTED_ERROR}
    </p>
  );
}
