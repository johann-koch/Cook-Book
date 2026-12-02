import { useRegisterSW } from 'virtual:pwa-register/react';

/** Registers the service worker and offers a reload when a new version is ready. */
export function UpdatePrompt() {
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW();

  if (!needRefresh) return null;
  return (
    <div role="status" className="fixed inset-x-4 bottom-20 z-50 flex flex-wrap items-center justify-end gap-x-4 gap-y-2 rounded-2xl md:inset-x-auto md:right-6 md:bottom-6 border border-border bg-surface px-5 py-4">
      <span className="mr-auto text-sm">Eine neue Version ist verfügbar.</span>
      <button type="button" onClick={() => setNeedRefresh(false)} className="min-h-11 rounded-full px-4 text-sm text-muted">
        Später
      </button>
      <button
        type="button"
        onClick={() => void updateServiceWorker(true)}
        className="min-h-11 rounded-full bg-accent px-4 text-sm font-medium text-accent-contrast"
      >
        Aktualisieren
      </button>
    </div>
  );
}
