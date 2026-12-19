import { useRouter } from '@tanstack/react-router';
import { useEffect } from 'react';

import { brusselsDay } from './season';

/** Reload the page's data when the app comes back to the front on another day than `today`. */
export const useRefreshOnNewDay = (today: string) => {
  const router = useRouter();

  useEffect(() => {
    const refreshOnNewDay = () => {
      if (document.visibilityState === 'visible' && brusselsDay(new Date()) !== today) {
        void router.invalidate();
      }
    };

    document.addEventListener('visibilitychange', refreshOnNewDay);

    return () => document.removeEventListener('visibilitychange', refreshOnNewDay);
  }, [router, today]);
};
