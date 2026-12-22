import { cn } from '@/lib/utils';

const LOOKS = {
  unlocked: 'bg-pea',
  locked: 'border-2 border-dashed border-input text-muted-foreground',
  secret: 'bg-joker',
};

/** A badge drawn as a pea, with a few characters on it. */
export function Medal({ mark, look }: { mark: string; look: keyof typeof LOOKS }) {
  return (
    <span
      aria-hidden
      className={cn(
        'grid size-14 shrink-0 place-items-center rounded-full text-xl font-display',
        LOOKS[look],
      )}
    >
      {mark}
    </span>
  );
}
