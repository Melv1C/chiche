import { challengeScore, withAmount, type currentChallenge } from '@/features/goals/lib/challenge';
import { excessOf, type Direction } from '@/features/goals/lib/limit';
import type { limitStreaks } from '@/features/goals/lib/limit-streaks';
import type { Rhythm } from '@/features/goals/lib/periods';
import { cn } from '@/lib/utils';

const MAX_PEAS = 52;

interface Day {
  day: string;
  amount: number;
  target: number;
  hasJoker: boolean;
}

interface PodProps {
  goal: {
    rhythm: Rhythm;
    direction: Direction;
    unit: string;
    target: number;
    startDate: string;
    week: Day[] | null;
    limitStreaks: ReturnType<typeof limitStreaks>;
    challenge: ReturnType<typeof currentChallenge>;
  };
  amount: number;
  today: string;
}

const weekday = (day: string) =>
  new Date(day).toLocaleDateString('fr-BE', { weekday: 'long', timeZone: 'UTC' });

/**
 * The progress of the current period: a pea per day of the week for a daily goal, a pea per unit
 * of the target for the others, a pea per day or week for a challenge. Over 52 of them, each
 * pea stands for several of them. A rest day is an empty ring. The pod of a limit starts full: a day
 * over it is an empty pea, and each unit logged empties one. A limit of 0 has a single pea.
 */
export function Pod({ goal, amount, today }: PodProps) {
  if (goal.direction === 'less') {
    return <LimitPod goal={goal} amount={amount} today={today} />;
  }

  if (goal.challenge) {
    const { length, current } = goal.challenge;
    const periods = withAmount(goal.challenge.periods, current, amount);
    const { done, total } = challengeScore({ current, periods });
    const [name, e] = goal.rhythm === 'weekly' ? ['semaine', 'e'] : ['jour', ''];
    const missed = total - done;
    const rests = periods.filter(({ target }) => target === 0).length;
    const count = Math.min(length, MAX_PEAS);

    return (
      <PodShell
        isPacked={count > 7}
        label={`${name} ${periods.length} sur ${length}, ${done} fait${e}${done > 1 ? 's' : ''}, ${missed} manqué${e}${missed > 1 ? 's' : ''}${rests > 0 ? `, ${rests} de repos` : ''}`}
      >
        {Array.from({ length: count }, (_, index) => {
          const first = Math.floor((index * length) / count);
          const end = Math.floor(((index + 1) * length) / count);

          const efforts = periods.slice(first, end).filter(({ target }) => target > 0);
          const restCount = periods.slice(first, end).length - efforts.length;

          const filled = efforts.reduce(
            (sum, item) => sum + Math.min(item.amount / item.target, 1),
            0,
          );

          return (
            <Pea
              key={first}
              fill={filled / Math.max(end - first - restCount, 1)}
              isRest={restCount === end - first}
              isSmall={count > 7}
              isToday={periods.length > first && periods.length <= end}
            />
          );
        })}
      </PodShell>
    );
  }

  if (goal.week) {
    const days = withAmount(goal.week, today, amount);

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

function LimitPod({ goal, amount, today }: PodProps) {
  const { target, unit, startDate, week, limitStreaks: streaks } = goal;

  if (week) {
    const isSavedOnceOver = (streaks?.over?.jokersLeft ?? 0) < (streaks?.held?.jokersLeft ?? 0);

    const days = withAmount(week, today, amount).map(item => {
      const excess = excessOf({ direction: 'less', ...item });

      return {
        day: item.day,
        excess,
        hasJoker: item.day === today ? excess > 0 && isSavedOnceOver : item.hasJoker,
      };
    });

    const label = days
      .filter(({ day }) => day >= startDate && day <= today)
      .map(
        ({ day, excess, hasJoker }) =>
          `${weekday(day)} ${excess > 0 ? `${excess} de trop` : 'tenu'}${hasJoker ? ' (joker)' : ''}`,
      )
      .join(', ');

    return (
      <PodShell label={label}>
        {days.map(({ day, excess, hasJoker }) => (
          <Pea
            key={day}
            fill={excess > 0 ? 0 : 1}
            letter={weekday(day)[0].toUpperCase()}
            hasJoker={hasJoker}
            isToday={day === today}
          />
        ))}
      </PodShell>
    );
  }

  const excess = excessOf({ direction: 'less', amount, target });
  const count = Math.min(Math.max(target, 1), MAX_PEAS);
  const full = target === 0 ? 1 - amount : ((target - amount) / target) * count;
  const held = target === 0 ? 'tenu' : `reste ${target - amount} sur ${target} ${unit}`;

  return (
    <PodShell isPacked={count > 7} label={excess > 0 ? `${excess} de trop` : held}>
      {Array.from({ length: count }, (_, index) => (
        <Pea key={index} fill={full - index} isSmall={count > 7} />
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
  isRest = false,
  isToday = false,
  isSmall = false,
}: {
  fill: number;
  letter?: string;
  hasJoker?: boolean;
  isRest?: boolean;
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
        hasJoker ? 'bg-joker' : !isRest && 'bg-pod-hole',
        isRest && 'border-2 border-pod-hole',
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
