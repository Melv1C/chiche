import { cn } from '@/lib/utils';

const MAX_PEAS = 52;

interface Day {
  day: string;
  amount: number;
  target: number;
  hasJoker: boolean;
}

interface PodProps {
  goal: { unit: string; target: number; startDate: string; week: Day[] | null };
  amount: number;
  today: string;
}

const weekday = (day: string) =>
  new Date(day).toLocaleDateString('fr-BE', { weekday: 'long', timeZone: 'UTC' });

/**
 * The progress of the current period: a pea per day of the week for a daily goal, a pea per unit
 * of the target for the others. Over 52 units, each pea stands for several of them.
 */
export function Pod({ goal, amount, today }: PodProps) {
  if (goal.week) {
    const days = goal.week.map(item => (item.day === today ? { ...item, amount } : item));

    const label = days
      .filter(({ day }) => day >= goal.startDate && day <= today)
      .map(
        item =>
          `${weekday(item.day)} ${item.amount} sur ${item.target}${item.hasJoker ? ' (joker)' : ''}`,
      )
      .join(', ');

    return (
      <PodShell label={label}>
        {days.map(item => (
          <Pea
            key={item.day}
            fill={item.amount / item.target}
            letter={weekday(item.day)[0].toUpperCase()}
            hasJoker={item.hasJoker}
            isToday={item.day === today}
          />
        ))}
      </PodShell>
    );
  }

  const count = Math.min(goal.target, MAX_PEAS);
  const filled = (amount / goal.target) * count;

  return (
    <PodShell isPacked={count > 7} label={`${amount} sur ${goal.target} ${goal.unit}`}>
      {Array.from({ length: count }, (_, index) => (
        <Pea key={index} fill={filled - index} isSmall={count > 7} />
      ))}
    </PodShell>
  );
}

function PodShell({
  label,
  isPacked = false,
  children,
}: {
  label: string;
  isPacked?: boolean;
  children: React.ReactNode;
}) {
  return (
    <figure
      aria-label={`Cosse : ${label}`}
      className={cn(
        'flex min-h-13 min-w-0 flex-1 flex-wrap content-center items-center gap-1 rounded-tl-xl rounded-tr-4xl rounded-br-xl rounded-bl-4xl bg-pod px-3 py-2',
        !isPacked && 'justify-around',
      )}
    >
      {children}
    </figure>
  );
}

function Pea({
  fill,
  letter,
  hasJoker = false,
  isToday = false,
  isSmall = false,
}: {
  fill: number;
  letter?: string;
  hasJoker?: boolean;
  isToday?: boolean;
  isSmall?: boolean;
}) {
  const height = Math.min(Math.max(fill, 0), 1) * 20;

  return (
    <svg
      viewBox="0 0 20 20"
      aria-hidden
      className={cn(
        'rounded-full',
        isSmall ? 'size-3.5' : 'max-w-8 min-w-0 flex-1',
        hasJoker ? 'bg-joker' : 'bg-pod-hole',
        isToday && 'ring-2 ring-background',
      )}
    >
      {!hasJoker && <rect y={20 - height} width="20" height={height} className="fill-pea" />}
      {letter && (
        <text
          x="10"
          y="13.5"
          fontSize="10"
          textAnchor="middle"
          className={cn(
            'font-bold',
            hasJoker || fill >= 0.5 ? 'fill-foreground' : 'fill-background',
          )}
        >
          {hasJoker ? '★' : letter}
        </text>
      )}
    </svg>
  );
}
