import { cva, type VariantProps } from 'class-variance-authority';
import { Check } from 'lucide-react';
import { useState, type CSSProperties } from 'react';

import type { currentChallenge } from '@/features/goals/lib/challenge';
import { levelOf } from '@/features/goals/lib/home';
import type { Direction } from '@/features/goals/lib/limit';
import type { Rhythm } from '@/features/goals/lib/periods';
import { isReached } from '@/features/goals/lib/target';
import type { GoalLog } from '@/features/goals/lib/use-goal-log';

const discVariants = cva(
  'relative isolate grid shrink-0 place-content-center overflow-hidden rounded-full border-hue bg-hue-soft font-display',
  {
    variants: {
      size: {
        default: 'size-19 border-5 text-2xl',
        big: 'size-36 border-6 text-5xl',
        solo: 'size-62 border-8 text-7xl',
      },
    },
    defaultVariants: { size: 'default' },
  },
);

export type DiscSize = NonNullable<VariantProps<typeof discVariants>['size']>;

interface DiscGoal {
  direction: Direction;
  target: number;
}

function Level({ goal, amount }: { goal: DiscGoal; amount: number }) {
  const style: CSSProperties & Record<'--level', number> = { '--level': levelOf(goal, amount) };

  return (
    <span
      aria-hidden
      className="absolute inset-0 -z-10 origin-bottom level bg-hue transition-transform duration-500 ease-spring motion-reduce:transition-none"
      style={style}
    />
  );
}

const isDone = ({ direction, target }: DiscGoal, amount: number) =>
  direction === 'more' && isReached({ amount, target });

/** The progress of a goal as a disc that fills up. The text beside it says the same. */
export function Disc({ goal, amount }: { goal: DiscGoal; amount: number }) {
  return (
    <span aria-hidden className={discVariants()}>
      <Level goal={goal} amount={amount} />
      {isDone(goal, amount) && <Check className="size-8" strokeWidth={4} />}
    </span>
  );
}

/** The disc of a goal as the button that logs its progress: « +1 », or « Fait » for the whole day of a challenge. */
export function LogButton({
  goal,
  log,
  size,
}: {
  goal: Parameters<GoalLog['add']>[0] & {
    title: string;
    rhythm: Rhythm;
    challenge: ReturnType<typeof currentChallenge>;
  };
  log: GoalLog;
  size?: DiscSize;
}) {
  const [taps, setTaps] = useState(0);

  const { amount } = log.progressOf(goal);
  const isWholeDay = goal.challenge !== null && goal.rhythm === 'daily';
  const label = isWholeDay ? 'Fait' : '+1';

  return (
    <button
      type="button"
      aria-label={`${label} : ${goal.title}`}
      disabled={isWholeDay && isDone(goal, amount)}
      className={discVariants({
        size,
        className:
          'cursor-pointer outline-none transition-transform focus-visible:ring-4 focus-visible:ring-ring active:scale-90 disabled:cursor-default motion-reduce:transition-none',
      })}
      onClick={() => {
        setTaps(taps + 1);

        log.add(goal, isWholeDay ? 'missing' : 'one');
      }}
    >
      <Level goal={goal} amount={amount} />
      {isDone(goal, amount) ? <Check className="size-8" strokeWidth={4} /> : label}
      {taps > 0 && (
        <span
          key={taps}
          aria-hidden
          className="absolute inset-0 grid animate-flash place-content-center bg-hue opacity-0 motion-reduce:hidden"
        >
          {isWholeDay ? 'Oui !' : '+1'}
        </span>
      )}
    </button>
  );
}
