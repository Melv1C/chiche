import { isAppleMobile, isStillClosed } from '@/features/install/lib/install-prompt';

interface Device {
  userAgent: string;
  maxTouchPoints: number;
  isInstalled: boolean;
  /** Whether this browser can receive push notifications. */
  canNotify: boolean;
  /** Whether the server has the keys that sign notifications. */
  hasServerKey: boolean;
  permission: NotificationPermission;
  /** Whether this device already has a push subscription. */
  isSubscribed: boolean;
}

/** Whether this device gets reminders, and if it cannot, why. An iPhone or an iPad needs Chiche installed first. */
export const reminderStatus = ({
  userAgent,
  maxTouchPoints,
  isInstalled,
  canNotify,
  hasServerKey,
  permission,
  isSubscribed,
}: Device) => {
  if (!hasServerKey) {
    return 'unsupported' as const;
  }

  if (!isInstalled && isAppleMobile(userAgent, maxTouchPoints)) {
    return 'install' as const;
  }

  if (!canNotify) {
    return 'unsupported' as const;
  }

  if (permission === 'denied') {
    return 'denied' as const;
  }

  return isSubscribed ? ('on' as const) : ('off' as const);
};

/** Whether to offer reminders on this device: when they are off and the card was not closed lately. */
export const showsReminderCard = ({
  closedAt,
  now,
  ...device
}: Device & {
  /** When the user last closed the card, 0 if never. */
  closedAt: number;
  now: number;
}) => reminderStatus(device) === 'off' && !isStillClosed(closedAt, now);
