import { useEffect } from 'react';

/** Keeps the screen on while `active`, where supported. Re-requested after the tab was hidden (browsers drop the lock then). */
export function useWakeLock(active = true) {
  useEffect(() => {
    if (!active) return;
    let lock: WakeLockSentinel | undefined;
    let done = false;
    const request = () => {
      if (done || document.visibilityState !== 'visible' || !navigator.wakeLock) return;
      navigator.wakeLock.request('screen').then(
        (l) => (done ? void l.release().catch(() => {}) : (lock = l)),
        () => {},
      );
    };
    request();
    document.addEventListener('visibilitychange', request);
    return () => {
      done = true;
      document.removeEventListener('visibilitychange', request);
      void lock?.release().catch(() => {});
    };
  }, [active]);
}
