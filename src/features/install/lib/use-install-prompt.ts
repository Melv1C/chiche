import { useSyncExternalStore } from 'react';

import { installPrompt } from './install-prompt';

interface InstallEvent extends Event {
  prompt: () => Promise<unknown>;
}

declare global {
  interface WindowEventMap {
    beforeinstallprompt: InstallEvent;
  }
}

const CLOSED_AT_KEY = 'chiche:install-closed-at';

const changes = new EventTarget();
let installEvent: InstallEvent | null = null;

const setInstallEvent = (event: InstallEvent | null) => {
  installEvent = event;

  changes.dispatchEvent(new Event('change'));
};

const subscribe = (onChange: () => void) => {
  changes.addEventListener('change', onChange);

  return () => changes.removeEventListener('change', onChange);
};

const currentPrompt = () =>
  installPrompt({
    userAgent: navigator.userAgent,
    maxTouchPoints: navigator.maxTouchPoints,
    hasInstallDialog: installEvent !== null,
    isInstalled: globalThis.matchMedia('(display-mode: standalone)').matches,
    closedAt: Number(localStorage.getItem(CLOSED_AT_KEY)),
    now: Date.now(),
  });

const close = () => {
  localStorage.setItem(CLOSED_AT_KEY, String(Date.now()));

  changes.dispatchEvent(new Event('change'));
};

const openDialog = () => {
  void installEvent?.prompt();

  setInstallEvent(null);
};

/** Keep the browser's install dialog for the card. The browser offers it once, on any page. */
export const listenForInstallDialog = () => {
  globalThis.addEventListener('beforeinstallprompt', event => {
    event.preventDefault();

    setInstallEvent(event);
  });

  globalThis.addEventListener('appinstalled', () => {
    setInstallEvent(null);
  });
};

/** How to offer the install on this device, if at all. Nothing on the server. */
export const useInstallPrompt = () => ({
  prompt: useSyncExternalStore(subscribe, currentPrompt, () => null),
  close,
  openDialog,
});
