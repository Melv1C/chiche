import { challengeScore, withAmount, type currentChallenge } from '@/features/goals/lib/challenge';
import { excessOf, type Direction } from '@/features/goals/lib/limit';
import type { limitStreaks } from '@/features/goals/lib/limit-streaks';
import type { Rhythm } from '@/features/goals/lib/periods';
import { cn } from '@/lib/utils';

const MAX_DISCS = 52;

interface Day {
  day: string;
  amount: number;
  target: number;
  hasJoker: boolean;
}

interface PeriodsProps {
  goal: {
    rhythm: Rhythm;
    direction: Direction;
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
 * The past of a goal: a disc per day of the week for a daily goal, a disc per day or week for a
 * challenge. Over 52 of them, each disc stands for several. A rest day is an empty ring, and a day
 * over a limit an empty disc. Nothing for the other goals.
 */
export function Periods({ goal, amount, today }: PeriodsProps) {
  if (goal.direction === 'less') {
    return goal.week && <LimitWeek goal={goal} week={goal.week} amount={amount} today={today} />;
  }

  if (goal.challenge) {
    const { length, current } = goal.challenge;
    const periods = withAmount(goal.challenge.periods, current, amount);
    const { done, total } = challengeScore({ current, periods });
    const [name, e] = goal.rhythm === 'weekly' ? ['semaine', 'e'] : ['jour', ''];
    const missed = total - done;
    const rests = periods.filter(({ target }) => target === 0).length;
    const count = Math.min(length, MAX_DISCS);

    return (
      <Row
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
            <Period
              key={first}
              fill={filled / Math.max(end - first - restCount, 1)}
              isRest={restCount === end - first}
              isSmall={count > 7}
              isToday={periods.length > first && periods.length <= end}
            />
          );
        })}
      </Row>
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
      <Row label={label}>
        {days.map(item => (
          <Period
            key={item.day}
            fill={item.amount / item.target}
            letter={weekday(item.day)[0].toUpperCase()}
            hasJoker={item.hasJoker}
            isToday={item.day === today}
          />
        ))}
      </Row>
    );
  }

  return null;
}

function LimitWeek({
  goal: { startDate, limitStreaks: streaks },
  week,
  amount,
  today,
}: PeriodsProps & { week: Day[] }) {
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
    <Row label={label}>
      {days.map(({ day, excess, hasJoker }) => (
        <Period
          key={day}
          fill={excess > 0 ? 0 : 1}
          letter={weekday(day)[0].toUpperCase()}
          hasJoker={hasJoker}
          isToday={day === today}
        />
      ))}
    </Row>
  );
}

function Row({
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
      aria-label={label}
      className={cn('flex flex-wrap items-center gap-1.5', !isPacked && 'justify-between')}
    >
      {children}
    </figure>
  );
}

function Period({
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
        isSmall ? 'size-4' : 'max-w-10 min-w-0 flex-1',
        hasJoker ? 'bg-joker' : !isRest && 'bg-hue-soft',
        isRest && 'border-2 border-hue-soft',
        isToday && 'ring-2 ring-foreground',
      )}
    >
      {!hasJoker && <rect y={20 - height} width="20" height={height} className="fill-hue" />}
      {letter && (
        <text
          x="10"
          y="13.5"
          fontSize="10"
          textAnchor="middle"
          className="fill-foreground font-bold"
        >
          {hasJoker ? '★' : letter}
        </text>
      )}
    </svg>
  );
}
