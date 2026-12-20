import { isAppleMobile, isStillClosed } from '@/features/install/lib/install-prompt';

interface Device {
  userAgent: string;
  maxTouchPoints: number;
  isInstalled: boolean;
  /** Whether the server has the keys that sign notifications. */
  hasServerKey: boolean;
  permission: NotificationPermission;
  /** Whether this device already has a push subscription. */
  isSubscribed: boolean;
  /** When the user last closed the card, 0 if never. */
  closedAt: number;
  now: number;
}

/** Whether to offer reminders on this device. An iPhone or an iPad needs Chiche installed first. */
export const showsReminderCard = ({
  userAgent,
  maxTouchPoints,
  isInstalled,
  hasServerKey,
  permission,
  isSubscribed,
  closedAt,
  now,
}: Device) =>
  hasServerKey &&
  permission !== 'denied' &&
  !isSubscribed &&
  !isStillClosed(closedAt, now) &&
  (isInstalled || !isAppleMobile(userAgent, maxTouchPoints));
