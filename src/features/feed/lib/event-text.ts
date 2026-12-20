import { BADGES } from '@/features/badges/lib/badges';
import { targetLabel } from '@/features/goals/lib/target-label';
import type { event } from '@/lib/db/event-schema';
import type { goal } from '@/lib/db/goal-schema';

type Event = Pick<typeof event.$inferSelect, 'kind' | 'target' | 'previousTarget' | 'badge'> &
  Pick<typeof goal.$inferSelect, 'title' | 'unit' | 'rhythm' | 'startDate'>;

const badgeText = (id: string | null) => {
  const badge = BADGES.find(item => item.id === id);

  return !badge || badge.isSecret === true
    ? 'a débloqué un badge secret'
    : `a débloqué le badge « ${badge.name} »`;
};

/** What the user did, to read after « Tu ». */
export const ownEventText = ({ kind, previousTarget, badge, title, ...goal }: Event) => {
  const label = targetLabel({ ...goal, target: goal.target ?? 0 });

  return {
    created: `promets : ${title}, ${label}`,
    reached: `as atteint ton objectif : ${title}, ${label}`,
    retargeted: `passes de ${previousTarget} à ${label} : ${title}`,
    badge: `as débloqué le badge « ${BADGES.find(item => item.id === badge)?.name} »`,
  }[kind];
};

/** What a friend did, to read after their name. It never names a secret badge. */
export const eventText = ({ kind, previousTarget, badge, title, ...goal }: Event) => {
  const label = targetLabel({ ...goal, target: goal.target ?? 0 });

  return {
    created: `promet : ${title}, ${label}`,
    reached: `a atteint son objectif : ${title}, ${label}`,
    retargeted: `passe de ${previousTarget} à ${label} : ${title}`,
    badge: badgeText(badge),
  }[kind];
};
