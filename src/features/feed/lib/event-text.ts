import { BADGES } from '@/features/badges/lib/badges';
import { isChallenge } from '@/features/goals/lib/goal-season';
import { brusselsDay, seasonOn } from '@/features/goals/lib/season';
import { longDate, scoreLabel, targetLabel } from '@/features/goals/lib/target-label';
import type { event } from '@/lib/db/event-schema';
import type { goal } from '@/lib/db/goal-schema';

type Event = Pick<
  typeof event.$inferSelect,
  'kind' | 'period' | 'target' | 'done' | 'previousTarget' | 'badge' | 'createdAt'
> &
  Pick<
    typeof goal.$inferSelect,
    'title' | 'unit' | 'rhythm' | 'direction' | 'startDate' | 'endDate'
  > & {
    isShared: boolean | null;
  };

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

const challengeLabel = ({ title, rhythm, startDate, endDate }: Event) =>
  endDate !== null && isChallenge({ rhythm, endDate })
    ? `${title}, du ${longDate(startDate)} au ${longDate(endDate)}`
    : null;

const finalScoreLabel = ({ title, rhythm, done, target }: Event) =>
  `${title}, ${scoreLabel(rhythm, { done: done ?? 0, total: target ?? 0 })}`;

const finalTotalLabel = ({ title, unit, done, target }: Event) =>
  `${title}, ${done} sur ${target} ${unit} à nous tous`;

const periodName = ({ rhythm }: Event) => (rhythm === 'weekly' ? 'de la semaine' : 'du jour');

/** What the user did, to read after « Tu ». */
export const ownEventText = (row: Event) => {
  const { kind, previousTarget, badge, title } = row;
  const label = labelOf(row);
  const challenge = challengeLabel(row);

  return {
    created: challenge ? `te lances un défi : ${challenge}` : `promets : ${title}, ${label}`,
    reached: challenge
      ? `as tenu ton défi ${periodName(row)} : ${title}, ${row.target} ${row.unit}`
      : `as ${row.isShared === true ? 'bouclé le total du groupe' : 'atteint ton objectif'} : ${title}, ${label}`,
    slipped: `as craqué : ${title}, ${label}`,
    retargeted: `passes de ${previousTarget} à ${label} : ${title}`,
    badge: `as débloqué le badge « ${BADGES.find(item => item.id === badge)?.name} »`,
    finished:
      row.isShared === true
        ? `as fini avec ton groupe : ${finalTotalLabel(row)}`
        : `as fini ton défi : ${finalScoreLabel(row)}`,
  }[kind];
};

/** What a friend did, to read after their name. It never names a secret badge. */
export const eventText = (row: Event) => {
  const { kind, previousTarget, badge, title } = row;
  const label = labelOf(row);
  const challenge = challengeLabel(row);

  return {
    created: challenge ? `se lance un défi : ${challenge}` : `promet : ${title}, ${label}`,
    reached: challenge
      ? `a tenu son défi ${periodName(row)} : ${title}, ${row.target} ${row.unit}`
      : `a ${row.isShared === true ? 'bouclé le total du groupe' : 'atteint son objectif'} : ${title}, ${label}`,
    slipped: `a craqué : ${title}, ${label}`,
    retargeted: `passe de ${previousTarget} à ${label} : ${title}`,
    badge: badgeText(badge),
    finished:
      row.isShared === true
        ? `a fini : ${finalTotalLabel(row)}`
        : `a fini son défi : ${finalScoreLabel(row)}`,
  }[kind];
};
