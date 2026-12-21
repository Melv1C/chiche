import { Link, createFileRoute, useRouter } from '@tanstack/react-router';
import { useState } from 'react';

import { AppPage } from '@/components/layout/app-page';
import { Button } from '@/components/ui/button';
import { fetchFeed, fetchReceivedReactions } from '@/features/feed/actions/feed';
import { Feed } from '@/features/feed/components/feed';
import { ReceivedReactions } from '@/features/feed/components/received-reactions';
import { fetchHome } from '@/features/goals/actions/goals';
import { GoalCard } from '@/features/goals/components/goal-card';
import { GoalSummary } from '@/features/goals/components/goal-summary';
import { PastGoals } from '@/features/goals/components/past-goals';
import { useRefreshOnNewDay } from '@/features/goals/lib/use-refresh-on-new-day';
import { StoppedGoal } from '@/features/groups/components/stopped-goal';
import { InstallCard } from '@/features/install/components/install-card';
import { Mascot } from '@/features/mascot/components/mascot';
import { lineFor } from '@/features/mascot/lib/lines';
import { moodOn, type Mood } from '@/features/mascot/lib/mood';
import { fetchPushKey } from '@/features/reminders/actions/devices';
import { ReminderCard } from '@/features/reminders/components/reminder-card';
import { forgetDevice } from '@/features/reminders/lib/use-reminder-card';
import { fetchWrappedCard } from '@/features/wrapped/actions/wrapped';
import { WrappedCard } from '@/features/wrapped/components/wrapped-card';
import { signOut } from '@/lib/auth/client';
import { cn } from '@/lib/utils';

export const Route = createFileRoute('/')({
  preloadStaleTime: 0,
  loader: async () => {
    const [home, wrapped, received, feed, pushKey] = await Promise.all([
      fetchHome(),
      fetchWrappedCard(),
      fetchReceivedReactions(),
      fetchFeed({ data: {} }),
      fetchPushKey(),
    ]);

    return {
      ...home,
      wrapped,
      received,
      feed,
      pushKey,
      firstLine: Math.floor(Math.random() * 100),
    };
  },
  component: HomePage,
});

function HomePage() {
  const { name, today, goals, toChoose, summaries, stopped, wrapped, received, feed, pushKey } =
    Route.useLoaderData();

  useRefreshOnNewDay(today);

  if ([goals, toChoose, summaries, stopped].some(items => items.length > 0)) {
    return <MainScreen key={today} />;
  }

  return (
    <AppPage>
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-6 px-6 py-10">
        <h1 className="font-display text-3xl">Salut {name}</h1>
        {wrapped && <WrappedCard wrapped={wrapped} />}
        <div className="grid justify-items-center gap-5 py-6 text-center">
          <img src="/chiche.svg" alt="" width={200} height={210} />
          <p className="text-lg">Aucun objectif. Pratique : rien à rater.</p>
          <Button asChild size="lg">
            <Link to="/objectifs/nouveau">Créer mon premier objectif</Link>
          </Button>
          <ChallengeLink />
        </div>
        <InstallCard />
        <ReminderCard serverKey={pushKey} />
        <ReceivedReactions events={received} />
        <Feed firstPage={feed} />
        <Footer />
      </main>
    </AppPage>
  );
}

function MainScreen() {
  const {
    today,
    goals,
    toChoose,
    summaries,
    stopped,
    wrapped,
    received,
    feed,
    pushKey,
    firstLine,
  } = Route.useLoaderData();

  const [mood, setMood] = useState<Mood>(() => moodOn(goals));
  const [turn, setTurn] = useState(0);

  const react = (next: Mood) => {
    setMood(next);

    setTurn(current => current + 1);
  };

  return (
    <AppPage>
      <main className="flex flex-1 flex-col">
        <header className="overflow-hidden bg-sky px-6 pt-6">
          <div className="mx-auto max-w-md">
            <p className="font-semibold first-letter:uppercase">
              {new Date(today).toLocaleDateString('fr-BE', {
                weekday: 'long',
                day: 'numeric',
                month: 'long',
                timeZone: 'UTC',
              })}
            </p>
            <h1 aria-live="polite" className="mt-2 min-h-24 font-display text-3xl leading-none">
              {lineFor(mood, firstLine + turn)}
            </h1>
            <div
              key={turn}
              className={cn(
                'mx-auto -mb-14 w-56 origin-bottom',
                turn > 0 && 'animate-hop motion-reduce:animate-none',
              )}
            >
              <Mascot mood={mood} />
            </div>
          </div>
        </header>
        <div className="relative mx-auto flex w-full max-w-md flex-1 flex-col gap-6 bg-background px-6 pt-6 pb-10">
          <span className="absolute -top-3 left-1/4 h-6 w-8 rounded-full bg-pea-shade" />
          <span className="absolute -top-3 right-1/4 h-6 w-8 rounded-full bg-pea-shade" />
          {stopped.map(goal => (
            <StoppedGoal key={goal.id} goal={goal} />
          ))}
          <PastGoals goals={toChoose} />
          {wrapped && <WrappedCard wrapped={wrapped} />}
          {summaries.map(summary => (
            <GoalSummary key={summary.id} summary={summary} />
          ))}
          <ul className="divide-y">
            {goals.map(goal => (
              <GoalCard
                key={goal.id}
                goal={goal}
                today={today}
                onAdd={hasReachedTarget => {
                  react(hasReachedTarget ? 'proud' : 'surprised');
                }}
                onTakeBack={() => {
                  react('sulking');
                }}
              />
            ))}
          </ul>
          <Button asChild variant="outline" size="lg">
            <Link to="/objectifs/nouveau">Ajouter un objectif</Link>
          </Button>
          <ChallengeLink />
          <InstallCard />
          <ReminderCard serverKey={pushKey} />
          <ReceivedReactions events={received} />
          <Feed firstPage={feed} />
          <Footer />
        </div>
      </main>
    </AppPage>
  );
}

function ChallengeLink() {
  return (
    <Button asChild variant="outline" size="lg">
      <Link to="/defis/nouveau">Lancer un défi</Link>
    </Button>
  );
}

function Footer() {
  return (
    <div className="mt-auto flex justify-center">
      <Button asChild variant="link-muted">
        <Link to="/reglages">Réglages</Link>
      </Button>
      <SignOutButton />
    </div>
  );
}

function SignOutButton() {
  const router = useRouter();

  const leave = async () => {
    await forgetDevice();

    await signOut();

    await router.invalidate();
  };

  return (
    <Button
      variant="link-muted"
      onClick={() => {
        void leave();
      }}
    >
      Se déconnecter
    </Button>
  );
}
