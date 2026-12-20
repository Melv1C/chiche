import { useEffect, useState } from 'react';

import { removeDevice, saveDevice } from '@/features/reminders/actions/devices';
import { PushDeviceSchema } from '@/schemas/reminder';

import { canNotify, currentSubscription, subscribe } from './push-subscription';
import { showsReminderCard } from './reminder-prompt';

const CLOSED_AT_KEY = 'chiche:reminder-closed-at';

const isShown = async (serverKey: string | null) =>
  canNotify() &&
  showsReminderCard({
    userAgent: navigator.userAgent,
    maxTouchPoints: navigator.maxTouchPoints,
    isInstalled: globalThis.matchMedia('(display-mode: standalone)').matches,
    hasServerKey: serverKey !== null,
    permission: Notification.permission,
    isSubscribed: (await currentSubscription()) !== null,
    closedAt: Number(localStorage.getItem(CLOSED_AT_KEY)),
    now: Date.now(),
  });

/** Whether to offer reminders on this device, and how to turn them on or close the offer. */
export const useReminderCard = (serverKey: string | null) => {
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const show = async () => {
      setShown(await isShown(serverKey));
    };

    void show();
  }, [serverKey]);

  const close = () => {
    localStorage.setItem(CLOSED_AT_KEY, String(Date.now()));

    setShown(false);
  };

  const activate = async () => {
    const subscription = serverKey ? await subscribe(serverKey) : null;

    if (!subscription) {
      close();

      return;
    }

    await saveDevice({ data: PushDeviceSchema.parse(subscription.toJSON()) });

    setShown(await isShown(serverKey));
  };

  return { shown, close, activate };
};

/** Stop the reminders on this device, before the user signs out. */
export const forgetDevice = async () => {
  const subscription = canNotify() ? await currentSubscription() : null;

  if (!subscription) {
    return;
  }

  await removeDevice({ data: { endpoint: subscription.endpoint } });

  await subscription.unsubscribe();
};
