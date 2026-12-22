import { createFileRoute } from '@tanstack/react-router';

import { AppPage } from '@/components/layout/app-page';
import { fetchGoal } from '@/features/goals/actions/days';
import { DayList } from '@/features/goals/components/day-list';
import { GoalProgress } from '@/features/goals/components/goal-progress';
import { GoalSettings } from '@/features/goals/components/goal-settings';
import { UndoButton } from '@/features/goals/components/undo-button';
import { longDate } from '@/features/goals/lib/target-label';
import { useGoalLog } from '@/features/goals/lib/use-goal-log';
import { useRefreshOnNewDay } from '@/features/goals/lib/use-refresh-on-new-day';
import { GroupSection } from '@/features/groups/components/group-section';
import { pageTitle } from '@/lib/site';

export const Route = createFileRoute('/objectifs/$goalId')({
  loader: async ({ params }) => fetchGoal({ data: params }),
  head: ({ loaderData }) => ({ meta: [{ title: pageTitle(loaderData?.title ?? 'Objectif') }] }),
  component: GoalPage,
});

function GoalPage() {
  const { goalId } = Route.useParams();
  const goal = Route.useLoaderData();
  const { title, startDate, today, progress, hue } = goal;
  const log = useGoalLog(progress ? [progress] : []);

  useRefreshOnNewDay(today);

  return (
    <AppPage floating={<UndoButton log={log} />}>
      <main
        data-hue={hue}
        className="mx-auto grid w-full max-w-md flex-1 content-start gap-6 px-6 pt-8 pb-20"
      >
        <h1 className="text-4xl leading-none font-display wrap-break-word">{title}</h1>
        {progress && <GoalProgress goal={progress} log={log} today={today} />}
        <p className="text-muted-foreground">
          {startDate > today
            ? `Commence le ${longDate(startDate)}. D’ici là, rien à corriger.`
            : 'Un oubli ? Corrige les 7 derniers jours. Avant, c’est de l’histoire ancienne.'}
        </p>
        <DayList goalId={goalId} goal={goal} />
        {goal.group && <GroupSection goalId={goalId} goal={goal} group={goal.group} />}
        <GoalSettings goalId={goalId} goal={goal} />
      </main>
    </AppPage>
  );
}
