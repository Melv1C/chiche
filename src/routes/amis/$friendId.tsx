import { Link, createFileRoute } from '@tanstack/react-router';

import { AppPage } from '@/components/layout/app-page';
import { fetchFriend } from '@/features/friends/actions/friends';
import { Disc } from '@/features/goals/components/disc';
import { Periods } from '@/features/goals/components/periods';
import { Score } from '@/features/goals/components/score';
import { Streak } from '@/features/goals/components/streak';
import { hueOf } from '@/features/goals/lib/home';
import { isRest } from '@/features/goals/lib/target';
import { progressLabel } from '@/features/goals/lib/target-label';
import { useRefreshOnNewDay } from '@/features/goals/lib/use-refresh-on-new-day';
import { pageTitle } from '@/lib/site';

export const Route = createFileRoute('/amis/$friendId')({
  loader: async ({ params }) => fetchFriend({ data: params }),
  head: ({ loaderData }) => ({ meta: [{ title: pageTitle(loaderData?.name ?? 'Ami') }] }),
  component: FriendPage,
});

function FriendPage() {
  const { name, today, goals } = Route.useLoaderData();

  useRefreshOnNewDay(today);

  return (
    <AppPage>
      <main className="mx-auto grid w-full max-w-md flex-1 content-start gap-6 px-6 py-10">
        <h1 className="text-4xl leading-none font-display wrap-break-word">{name}</h1>
        {goals.length === 0 && (
          <p className="text-muted-foreground">
            Aucun objectif public. Rien à promettre, ou quelque chose à cacher ?
          </p>
        )}
        <ul className="divide-y">
          {goals.map((goal, index) => (
            <li key={goal.id} data-hue={hueOf(index)} className="grid gap-3 py-4">
              <div className="flex items-center gap-4">
                <div className="min-w-0 flex-1">
                  <h2 className="text-xl font-bold wrap-break-word">{goal.title}</h2>
                  <p className="text-muted-foreground first-letter:uppercase">
                    {progressLabel(goal, goal.amount)}
                    {goal.share !== null && `, dont ${goal.share} par ${name}`}
                  </p>
                  <Streak goal={goal} amount={goal.amount} />
                  <Score goal={goal} amount={goal.amount} />
                </div>
                {!isRest(goal) && <Disc goal={goal} amount={goal.amount} />}
              </div>
              <Periods goal={goal} amount={goal.amount} today={today} />
            </li>
          ))}
        </ul>
        <Link to="/amis" className="text-center font-semibold underline">
          Retour à mes amis
        </Link>
      </main>
    </AppPage>
  );
}
