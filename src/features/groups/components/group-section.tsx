import { ShareLink } from '@/components/share-link';
import type { fetchGoal } from '@/features/goals/actions/days';
import { progressLabel, streakLabel } from '@/features/goals/lib/target-label';

type Goal = Awaited<ReturnType<typeof fetchGoal>>;

/** The members of a group goal with their progress, and the link to join it. */
export function GroupSection({
  goal,
  group: { link, members },
}: {
  goal: Goal;
  group: NonNullable<Goal['group']>;
}) {
  return (
    <section aria-labelledby="group" className="grid gap-5 border-t pt-6">
      <h2 id="group" className="text-xl font-bold">
        Ton groupe
      </h2>
      <ul className="divide-y">
        {members.map(({ id, name, isMe, progress, streak }) => (
          <li key={id} className="py-3">
            <h3 className="font-bold wrap-break-word">{isMe ? 'Toi' : name}</h3>
            {goal.startDate <= goal.today && (
              <p className="wrap-break-word text-muted-foreground">
                {progressLabel({ ...goal, target: progress.target }, progress.amount)}
              </p>
            )}
            {streak > 0 && <p className="font-semibold">{streakLabel(goal.rhythm, streak)}</p>}
          </li>
        ))}
      </ul>
      <p className="text-muted-foreground">Envoie le lien à qui ose vous suivre.</p>
      <ShareLink link={link} label="Le lien du groupe" />
    </section>
  );
}
