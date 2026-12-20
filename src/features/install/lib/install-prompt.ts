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

/** How this device installs Chiche: with the share menu's steps or the browser's dialog, if at all. */
export const installPrompt = ({
  userAgent,
  maxTouchPoints,
  hasInstallDialog,
  isInstalled,
  closedAt,
  now,
}: Device) => {
  if (isInstalled || now - closedAt < CLOSED_FOR_MS) {
    return null;
  }

  const isIpadAsMac = userAgent.includes('Macintosh') && maxTouchPoints > 1;

  if (isIpadAsMac || /iPhone|iPad/u.test(userAgent)) {
    return 'steps';
  }

  return hasInstallDialog && userAgent.includes('Android') ? 'dialog' : null;
};
