/** System notifications for finished timers. Only a help: browsers pause hidden web apps, so it may arrive late or not at all. */

export const notificationsSupported = () => typeof Notification !== 'undefined';

/** Call from a tap. Asks once; a refusal is respected. */
export async function askNotificationPermission(): Promise<void> {
  if (notificationsSupported() && Notification.permission === 'default') await Notification.requestPermission().catch(() => {});
}

export async function notifyTimerDone(id: string, title: string, body: string): Promise<void> {
  if (!notificationsSupported() || Notification.permission !== 'granted') return;
  const options: NotificationOptions & { vibrate?: number[]; renotify?: boolean } = {
    body,
    tag: `timer-${id}`,
    renotify: true,
    requireInteraction: true,
    vibrate: [300, 150, 300, 150, 300],
    icon: `${import.meta.env.BASE_URL}pwa-192x192.png`,
  };
  try {
    // Android only allows notifications through the service worker.
    const reg = await navigator.serviceWorker?.getRegistration();
    if (reg) return await reg.showNotification(title, options);
    new Notification(title, options);
  } catch {
    // not allowed here: the in-app alarm has to do
  }
}
