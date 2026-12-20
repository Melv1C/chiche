import { useEffect, useState } from 'react';

import { removeDevice, saveDevice } from '@/features/reminders/actions/devices';
import { PushDeviceSchema } from '@/schemas/reminder';

import { canNotify, currentSubscription, subscribe } from './push-subscription';
import { reminderStatus, showsReminderCard } from './reminder-prompt';

const CLOSED_AT_KEY = 'chiche:reminder-closed-at';

const readDevice = async (serverKey: string | null) => ({
  userAgent: navigator.userAgent,
  maxTouchPoints: navigator.maxTouchPoints,
  isInstalled: globalThis.matchMedia('(display-mode: standalone)').matches,
  canNotify: canNotify(),
  hasServerKey: serverKey !== null,
  permission: canNotify() ? Notification.permission : 'default',
  isSubscribed: canNotify() && (await currentSubscription()) !== null,
});

const isShown = async (serverKey: string | null) =>
  showsReminderCard({
    ...(await readDevice(serverKey)),
    closedAt: Number(localStorage.getItem(CLOSED_AT_KEY)),
    now: Date.now(),
  });

const turnOn = async (serverKey: string | null) => {
  const subscription = serverKey ? await subscribe(serverKey) : null;

  if (!subscription) {
    return false;
  }

  await saveDevice({ data: PushDeviceSchema.parse(subscription.toJSON()) });

  return true;
};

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
    if (!(await turnOn(serverKey))) {
      close();

      return;
    }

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

/** Whether this device gets reminders, null until known, and how to turn them on or off. */
export const useReminderStatus = (serverKey: string | null) => {
  const [status, setStatus] = useState<ReturnType<typeof reminderStatus> | null>(null);

  const refresh = async () => {
    setStatus(reminderStatus(await readDevice(serverKey)));
  };

  useEffect(() => {
    const read = async () => {
      setStatus(reminderStatus(await readDevice(serverKey)));
    };

    void read();
  }, [serverKey]);

  const activate = async () => {
    await turnOn(serverKey);

    await refresh();
  };

  const deactivate = async () => {
    await forgetDevice();

    await refresh();
  };

  return { status, activate, deactivate };
};
