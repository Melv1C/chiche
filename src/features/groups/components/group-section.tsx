import { useRouter } from '@tanstack/react-router';

import { ConfirmAction } from '@/components/confirm-action';
import { ShareLink } from '@/components/share-link';
import { useAnnounceBadges } from '@/features/badges/lib/use-announce-badges';
import type { fetchGoal } from '@/features/goals/actions/days';
import { progressLabel, scoreLabel, streakLabel } from '@/features/goals/lib/target-label';
import { removeMember, replaceLink } from '@/features/groups/actions/manage-group';

type Goal = Awaited<ReturnType<typeof fetchGoal>>;

/** The members of a group goal with their progress, or their share of a shared total, and the link to join it. The creator can remove a member and replace the link. Once a goal is over, only the scores or the shares stay. */
export function GroupSection({
  goalId,
  goal,
  group: { link, members, isCreator, total, formerShare },
}: {
  goalId: string;
  goal: Goal;
  group: NonNullable<Goal['group']>;
}) {
  const router = useRouter();
  const announceBadges = useAnnounceBadges();
  const isOver = goal.endDate !== null && goal.endDate < goal.today;

  return (
    <section aria-labelledby="group" className="grid gap-5 border-t pt-6">
      <h2 id="group" className="text-xl font-bold">
        Ton groupe
      </h2>
      {total !== null && goal.startDate <= goal.today && (
        <p className="font-semibold wrap-break-word">{progressLabel(goal, total)}</p>
      )}
      <ul className="divide-y">
        {members.map(({ id, name, isMe, isUndecided, progress, streak, score }) => (
          <li key={id} className="flex flex-wrap items-center justify-between gap-x-2 py-3">
            <div className="min-w-0">
              <h3 className="font-bold wrap-break-word">{isMe ? 'Toi' : name}</h3>
              {isUndecided ? (
                <p className="text-muted-foreground">n’a pas encore choisi</p>
              ) : (
                <>
                  {goal.startDate <= goal.today && (!isOver || total !== null) && (
                    <p className="wrap-break-word text-muted-foreground first-letter:uppercase">
                      {total === null
                        ? progressLabel({ ...goal, target: progress.target }, progress.amount)
                        : `${progress.amount} ${goal.unit}`}
                    </p>
                  )}
                  {streak > 0 && (
                    <p className="font-semibold">{streakLabel(goal.rhythm, streak)}</p>
                  )}
                  {score && (score.total > 0 || isOver) && (
                    <p className="font-semibold">{scoreLabel(goal.rhythm, score)}</p>
                  )}
                </>
              )}
            </div>
            {isCreator && !isMe && !isOver && (
              <ConfirmAction
                trigger={`Retirer ${name}`}
                question={`Retirer ${name} ? Le lien change aussi : l’ancien ne marchera plus.`}
                cancel="Non, annuler"
                confirm="Oui, retirer"
                action={async () => {
                  announceBadges(await removeMember({ data: { goalId, memberGoalId: id } }));

                  await router.invalidate();
                }}
              />
            )}
          </li>
        ))}
        {formerShare > 0 && (
          <li className="py-3">
            <h3 className="font-bold">Anciens membres</h3>
            <p className="wrap-break-word text-muted-foreground">
              {formerShare} {goal.unit}
            </p>
          </li>
        )}
      </ul>
      {!isOver && (
        <>
          <p className="text-muted-foreground">Envoie le lien à qui ose vous suivre.</p>
          <ShareLink link={link} label="Le lien du groupe" />
        </>
      )}
      {isCreator && !isOver && (
        <ConfirmAction
          trigger="Changer le lien"
          question="Changer le lien ? L’ancien ne marchera plus."
          cancel="Non, annuler"
          confirm="Oui, changer"
          action={async () => {
            announceBadges(await replaceLink({ data: { goalId } }));

            await router.invalidate();
          }}
        />
      )}
    </section>
  );
}
