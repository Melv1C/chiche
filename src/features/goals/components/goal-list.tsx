import { Link } from '@tanstack/react-router';
import { Check } from 'lucide-react';
import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react';

import { Failure } from '@/components/failure';
import type { fetchHome } from '@/features/goals/actions/goals';
import { hueOf, sectionOf, type Section } from '@/features/goals/lib/home';
import { isOnTrack, isRest } from '@/features/goals/lib/target';
import {
  groupLabel,
  longDate,
  progressLabel,
  targetLabel,
} from '@/features/goals/lib/target-label';
import type { GoalLog } from '@/features/goals/lib/use-goal-log';
import { cn } from '@/lib/utils';

import { LogButton, type DiscSize } from './disc';

type Goal = Awaited<ReturnType<typeof fetchHome>>['goals'][number];

const SETTLE_DELAY = 1100;

const SECTIONS = ['todo', 'calm', 'done'] as const;

// WARNING: a goal changes section a little late, or a second tap would land on the goal that took its place
const useSettledSections = (goals: { id: string; section: Section }[]) => {
  const latest = goals.map(({ id, section }) => `${id} ${section}`).join(',');
  const [settled, setSettled] = useState(latest);

  useEffect(() => {
    const timer = setTimeout(() => {
      setSettled(latest);
    }, SETTLE_DELAY);

    return () => {
      clearTimeout(timer);
    };
  }, [latest]);

  return goals.map(
    ({ id, section }) => SECTIONS.find(name => settled.includes(`${id} ${name}`)) ?? section,
  );
};

const useSlide = () => {
  const list = useRef<HTMLDivElement>(null);
  const places = useRef(new Map<string, { left: number; top: number }>());

  useLayoutEffect(() => {
    const isStill = globalThis.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const next = new Map<string, { left: number; top: number }>();

    for (const item of list.current?.querySelectorAll<HTMLElement>('[data-goal]') ?? []) {
      const id = item.dataset.goal ?? '';
      const last = places.current.get(id);
      const left = item.offsetLeft;
      const top = item.offsetTop;

      next.set(id, { left, top });

      if (last && !isStill && (last.left !== left || last.top !== top)) {
        item.animate(
          [
            { transform: `translate(${last.left - left}px, ${last.top - top}px)` },
            { transform: 'none' },
          ],
          { duration: 420, easing: 'cubic-bezier(0.3, 1.2, 0.5, 1)' },
        );
      }
    }

    places.current = next;
  });

  return list;
};

/** The goals of the home page: what is left to do first, larger when little is left, then what can wait, then what is done. */
export function GoalList({ goals, log }: { goals: Goal[]; log: GoalLog }) {
  const sections = useSettledSections(
    goals.map(goal => ({
      id: goal.id,
      section: sectionOf(goal, log.progressOf(goal).amount),
    })),
  );

  const rows = goals.map((goal, index) => ({
    goal,
    hue: hueOf(index),
    section: sections[index],
  }));

  const list = useSlide();

  const [todo, calm, done] = SECTIONS.map(name => rows.filter(({ section }) => section === name));

  const size = ({ 1: 'solo', 2: 'big' } as const)[todo.length] ?? 'default';

  return (
    <div ref={list} className="relative grid gap-6">
      {todo.length > 0 && (
        <ListSection title="À finir" isTitleHidden>
          <ul>
            {todo.map(row => (
              <GoalRow key={row.goal.id} {...row} log={log} size={size} />
            ))}
          </ul>
        </ListSection>
      )}
      {calm.length > 0 && (
        <ListSection title="Sans urgence">
          <ul>
            {calm.map(row => (
              <GoalRow key={row.goal.id} {...row} log={log} />
            ))}
          </ul>
        </ListSection>
      )}
      {done.length > 0 && (
        <ListSection title="C’est fait">
          <ul className="mt-2 flex flex-wrap gap-2">
            {done.map(({ goal, hue }) => (
              <li key={goal.id} data-goal={goal.id} data-hue={hue} className="max-w-full">
                <h3>
                  <Link
                    to="/objectifs/$goalId"
                    params={{ goalId: goal.id }}
                    className="flex min-h-11 items-center gap-2 rounded-3xl bg-hue py-2 pr-5 pl-4 font-semibold"
                  >
                    <Check aria-hidden className="size-4 shrink-0" strokeWidth={4} />
                    <span className="min-w-0 wrap-break-word">{goal.title}</span>
                  </Link>
                </h3>
              </li>
            ))}
          </ul>
        </ListSection>
      )}
    </div>
  );
}

function ListSection({
  title,
  isTitleHidden = false,
  children,
}: {
  title: string;
  isTitleHidden?: boolean;
  children: ReactNode;
}) {
  const id = useId();

  return (
    <section aria-labelledby={id}>
      <h2 id={id} className={isTitleHidden ? 'sr-only' : 'text-lg font-bold'}>
        {title}
      </h2>
      {children}
    </section>
  );
}

function GoalRow({
  goal,
  hue,
  log,
  size = 'default',
}: {
  goal: Goal;
  hue: number;
  log: GoalLog;
  size?: DiscSize;
}) {
  const { amount, share } = log.progressOf(goal);
  const isDone = sectionOf(goal, amount) === 'done';

  return (
    <li
      data-goal={goal.id}
      data-hue={hue}
      className={cn(
        'relative isolate flex items-center gap-4 py-2',
        size === 'big' && 'py-3',
        size === 'solo' && 'flex-col gap-6 py-3',
      )}
    >
      <span
        aria-hidden
        className={cn(
          'absolute -inset-x-3 inset-y-1 -z-10 rounded-4xl bg-hue-soft motion-reduce:transition-none',
          isDone ? 'wipe-in' : 'wipe-out',
        )}
      />
      <div
        className={cn(
          'relative min-w-0 flex-1 transition-transform',
          size === 'solo' && 'w-full',
          isDone && 'translate-x-2',
        )}
      >
        <h3
          className={cn(
            'text-xl/tight font-bold wrap-break-word',
            size !== 'default' && 'text-3xl font-display',
          )}
        >
          <Link
            to="/objectifs/$goalId"
            params={{ goalId: goal.id }}
            className="after:absolute after:inset-0"
          >
            {goal.title}
          </Link>
        </h3>
        {goal.hasStarted ? (
          <p aria-live="polite" className="wrap-break-word first-letter:uppercase">
            {progressLabel(goal, amount)}
            {share !== null && `, dont ${share} de toi`}
          </p>
        ) : (
          <>
            {!goal.challenge && <p className="first-letter:uppercase">{targetLabel(goal)}</p>}
            <p>Commence le {longDate(goal.startDate)}</p>
          </>
        )}
        {goal.hasStarted && goal.others && !isRest(goal) && (
          <p className="text-sm text-muted-foreground">
            {groupLabel(goal, {
              done: goal.others.done + (isOnTrack({ ...goal, amount }) ? 1 : 0),
              total: goal.others.count + 1,
            })}
          </p>
        )}
        {log.failedId === goal.id && <Failure />}
      </div>
      {goal.hasStarted && !isRest(goal) && <LogButton goal={goal} log={log} size={size} />}
    </li>
  );
}
