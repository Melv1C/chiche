/** Whether this browser can receive push notifications. */
export const canNotify = () =>
  'Notification' in globalThis && 'PushManager' in globalThis && 'serviceWorker' in navigator;

/** Register the service worker that shows notifications. */
export const registerServiceWorker = () => {
  if (canNotify()) {
    void navigator.serviceWorker.register('/sw.js');
  }
};

/** This device's push subscription, if any. */
export const currentSubscription = async () => {
  const registration = await navigator.serviceWorker.getRegistration();

  return (await registration?.pushManager.getSubscription()) ?? null;
};

/** Ask for the permission, then subscribe this device with the server's key. Null when refused. */
export const subscribe = async (serverKey: string) => {
  if ((await Notification.requestPermission()) !== 'granted') {
    return null;
  }

  const registration = await navigator.serviceWorker.ready;

  return registration.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: serverKey,
  });
};
