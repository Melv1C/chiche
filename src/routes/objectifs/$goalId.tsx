import { Link, createFileRoute } from '@tanstack/react-router';

import { fetchGoal } from '@/features/goals/actions/days';
import { DayList } from '@/features/goals/components/day-list';
import { GoalSettings } from '@/features/goals/components/goal-settings';
import { longDate } from '@/features/goals/lib/target-label';
import { useRefreshOnNewDay } from '@/features/goals/lib/use-refresh-on-new-day';
import { GroupSection } from '@/features/groups/components/group-section';
import { pageTitle } from '@/lib/site';

export const Route = createFileRoute('/objectifs/$goalId')({
  preloadStaleTime: 0,
  loader: async ({ params }) => fetchGoal({ data: params }),
  head: ({ loaderData }) => ({ meta: [{ title: pageTitle(loaderData?.title ?? 'Objectif') }] }),
  component: GoalPage,
});

function GoalPage() {
  const { goalId } = Route.useParams();
  const goal = Route.useLoaderData();
  const { title, startDate, today } = goal;

  useRefreshOnNewDay(today);

  return (
    <main className="mx-auto grid w-full max-w-md gap-6 px-6 py-10">
      <div>
        <h1 className="font-display text-3xl wrap-break-word">{title}</h1>
        <p className="mt-2 text-muted-foreground">
          {startDate > today
            ? `Commence le ${longDate(startDate)}. D’ici là, rien à corriger.`
            : 'Un oubli ? Corrige les 7 derniers jours. Avant, c’est de l’histoire ancienne.'}
        </p>
      </div>
      <DayList goalId={goalId} goal={goal} />
      {goal.group && <GroupSection goalId={goalId} goal={goal} group={goal.group} />}
      <GoalSettings goalId={goalId} goal={goal} />
      <Link to="/" className="text-center font-semibold underline">
        Retour à mes objectifs
      </Link>
    </main>
  );
}
