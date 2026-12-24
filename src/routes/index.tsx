import { Link, createFileRoute } from '@tanstack/react-router';
import { useState } from 'react';

import { AppPage } from '@/components/layout/app-page';
import { Button } from '@/components/ui/button';
import { useCheckBadges } from '@/features/badges/lib/use-check-badges';
import { fetchHome } from '@/features/goals/actions/goals';
import { GoalList } from '@/features/goals/components/goal-list';
import { GoalSummary } from '@/features/goals/components/goal-summary';
import { PastGoals } from '@/features/goals/components/past-goals';
import { UndoButton } from '@/features/goals/components/undo-button';
import { sectionOf } from '@/features/goals/lib/home';
import { useGoalLog } from '@/features/goals/lib/use-goal-log';
import { useRefreshOnNewDay } from '@/features/goals/lib/use-refresh-on-new-day';
import { StoppedGoal } from '@/features/groups/components/stopped-goal';
import { InstallCard } from '@/features/install/components/install-card';
import { Mascot } from '@/features/mascot/components/mascot';
import { lineFor } from '@/features/mascot/lib/lines';
import { moodOn, type Mood } from '@/features/mascot/lib/mood';
import { fetchPushKey } from '@/features/reminders/actions/devices';
import { ReminderCard } from '@/features/reminders/components/reminder-card';
import { fetchWrappedCard } from '@/features/wrapped/actions/wrapped';
import { WrappedCard } from '@/features/wrapped/components/wrapped-card';
import { cn } from '@/lib/utils';

export const Route = createFileRoute('/')({
  loader: async () => {
    const [home, wrapped, pushKey] = await Promise.all([
      fetchHome(),
      fetchWrappedCard(),
      fetchPushKey(),
    ]);

    return {
      ...home,
      wrapped,
      pushKey,
      firstLine: Math.floor(Math.random() * 100),
    };
  },
  component: HomePage,
});

function HomePage() {
  const { today, goals, toChoose, summaries, stopped } = Route.useLoaderData();

  useRefreshOnNewDay(today);

  if ([goals, toChoose, summaries, stopped].some(items => items.length > 0)) {
    return <MainScreen key={today} />;
  }

  return <EmptyScreen />;
}

function EmptyScreen() {
  const { name, wrapped, pushKey } = Route.useLoaderData();

  useCheckBadges();

  return (
    <AppPage>
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-6 px-6 py-10">
        <h1 className="text-4xl leading-none font-display">Salut {name}</h1>
        {wrapped && <WrappedCard wrapped={wrapped} />}
        <div className="grid justify-items-center gap-5 py-6 text-center">
          <img src="/chiche.svg" alt="" width={200} height={210} />
          <p className="text-lg">Aucun objectif. Pratique : rien à rater.</p>
          <Button asChild size="lg">
            <Link to="/objectifs/nouveau">Créer mon premier objectif</Link>
          </Button>
        </div>
        <InstallCard />
        <ReminderCard serverKey={pushKey} />
      </main>
    </AppPage>
  );
}

const headline = (left: number) => {
  if (left === 0) {
    return 'Rien à finir.';
  }

  return left === 1 ? 'Plus qu’un.' : `${left} à finir`;
};

function MainScreen() {
  const { goals, toChoose, summaries, stopped, wrapped, pushKey, firstLine } =
    Route.useLoaderData();

  const [mascot, setMascot] = useState<{ mood: Mood; line: number; hasReacted: boolean }>(() => ({
    mood: moodOn(goals),
    line: firstLine,
    hasReacted: false,
  }));

  useCheckBadges();

  const log = useGoalLog(goals, mood => {
    setMascot(({ line }) => ({ mood, line: line + 1, hasReacted: true }));
  });

  const left = goals.filter(goal => sectionOf(goal, log.progressOf(goal).amount) === 'todo').length;

  return (
    <AppPage floating={<UndoButton log={log} />}>
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-6 px-6 pt-6 pb-20">
        <header className="flex min-h-24 items-start justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-4xl leading-none font-display">{headline(left)}</h1>
            <p aria-live="polite" className="mt-2 text-lg/tight">
              {lineFor(mascot.mood, mascot.line)}
            </p>
          </div>
          <div
            key={mascot.line}
            className={cn(
              'w-20 shrink-0 origin-bottom',
              mascot.hasReacted && 'animate-hop motion-reduce:animate-none',
            )}
          >
            <Mascot mood={mascot.mood} />
          </div>
        </header>
        {stopped.map(goal => (
          <StoppedGoal key={goal.id} goal={goal} />
        ))}
        <PastGoals goals={toChoose} />
        {wrapped && <WrappedCard wrapped={wrapped} />}
        {summaries.map(summary => (
          <GoalSummary key={summary.id} summary={summary} />
        ))}
        <GoalList goals={goals} log={log} />
        <InstallCard />
        <ReminderCard serverKey={pushKey} />
      </main>
    </AppPage>
  );
}
