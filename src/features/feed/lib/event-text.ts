import { BADGES } from '@/features/badges/lib/badges';
import { brusselsDay, seasonOn } from '@/features/goals/lib/season';
import { targetLabel } from '@/features/goals/lib/target-label';
import type { event } from '@/lib/db/event-schema';
import type { goal } from '@/lib/db/goal-schema';

type Event = Pick<
  typeof event.$inferSelect,
  'kind' | 'period' | 'target' | 'previousTarget' | 'badge' | 'createdAt'
> &
  Pick<typeof goal.$inferSelect, 'title' | 'unit' | 'rhythm' | 'startDate'>;

const labelOf = ({ startDate, period, createdAt, target, ...goal }: Event) =>
  targetLabel({
    ...goal,
    target: target ?? 0,
    season: seasonOn(startDate, period ?? brusselsDay(createdAt)),
  });

const badgeText = (id: string | null) => {
  const badge = BADGES.find(item => item.id === id);

  return !badge || badge.isSecret === true
    ? 'a débloqué un badge secret'
    : `a débloqué le badge « ${badge.name} »`;
};

/** What the user did, to read after « Tu ». */
export const ownEventText = (row: Event) => {
  const { kind, previousTarget, badge, title } = row;
  const label = labelOf(row);

  return {
    created: `promets : ${title}, ${label}`,
    reached: `as atteint ton objectif : ${title}, ${label}`,
    retargeted: `passes de ${previousTarget} à ${label} : ${title}`,
    badge: `as débloqué le badge « ${BADGES.find(item => item.id === badge)?.name} »`,
  }[kind];
};

/** What a friend did, to read after their name. It never names a secret badge. */
export const eventText = (row: Event) => {
  const { kind, previousTarget, badge, title } = row;
  const label = labelOf(row);

  return {
    created: `promet : ${title}, ${label}`,
    reached: `a atteint son objectif : ${title}, ${label}`,
    retargeted: `passe de ${previousTarget} à ${label} : ${title}`,
    badge: badgeText(badge),
  }[kind];
};
