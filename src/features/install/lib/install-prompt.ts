const CLOSED_FOR_MS = 30 * 24 * 60 * 60 * 1000;

interface Device {
  userAgent: string;
  maxTouchPoints: number;
  /** Whether the browser has offered its own install dialog. */
  hasInstallDialog: boolean;
  isInstalled: boolean;
  /** When the user last closed the card, 0 if never. */
  closedAt: number;
  now: number;
}

/** Whether a card closed at `closedAt` stays hidden at `now`. */
export const isStillClosed = (closedAt: number, now: number) => now - closedAt < CLOSED_FOR_MS;

/** Whether the device is an iPhone or an iPad, including an iPad that reports itself as a Mac. */
export const isAppleMobile = (userAgent: string, maxTouchPoints: number) =>
  (userAgent.includes('Macintosh') && maxTouchPoints > 1) || /iPhone|iPad/u.test(userAgent);

/** How this device installs Chiche: with the share menu's steps or the browser's dialog, if at all. */
export const installPrompt = ({
  userAgent,
  maxTouchPoints,
  hasInstallDialog,
  isInstalled,
  closedAt,
  now,
}: Device) => {
  if (isInstalled || isStillClosed(closedAt, now)) {
    return null;
  }

  if (isAppleMobile(userAgent, maxTouchPoints)) {
    return 'steps';
  }

  return hasInstallDialog && userAgent.includes('Android') ? 'dialog' : null;
};
