import { createContext, use, useCallback, type Dispatch, type SetStateAction } from 'react';

import type { unlockBadges } from './unlock-badges';

export type UnlockedBadges = Awaited<ReturnType<typeof unlockBadges>>;

export const AnnounceContext = createContext<Dispatch<SetStateAction<UnlockedBadges>> | null>(null);

/** A function that shows the badges an action has just unlocked, over any page. */
export const useAnnounceBadges = () => {
  const setBadges = use(AnnounceContext);

  return useCallback(
    (unlocked: UnlockedBadges) => setBadges?.(current => [...current, ...unlocked]),
    [setBadges],
  );
};
