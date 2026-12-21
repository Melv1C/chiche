import { useEffect } from 'react';

import { checkBadges } from '@/features/badges/actions/badges';

import { useAnnounceBadges } from './use-announce-badges';

/** Announce the badges earned without an action when the page opens. */
export const useCheckBadges = () => {
  const announceBadges = useAnnounceBadges();

  useEffect(() => {
    const check = async () => {
      announceBadges(await checkBadges());
    };

    void check();
  }, [announceBadges]);
};
