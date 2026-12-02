import { useRef, useState } from 'react';
import { Share2 } from 'lucide-react';
import type { SharePackage } from './package';
import { sendPackage } from './send';

const DOWNLOADED = 'Datei gespeichert (meist im Ordner Downloads). Du kannst sie jetzt per Mail, Messenger oder Bluetooth verschicken.';

/** Exports on tap (the share sheet must open in direct response to it) and reports what happened. */
export function ShareButton({ load, label = 'Teilen', className }: { load: () => Promise<SharePackage>; label?: string; className?: string }) {
  const [status, setStatus] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  // Safari opens the share sheet only shortly after a tap: start reading the data when the finger touches down.
  const pending = useRef<Promise<SharePackage> | null>(null);
  const preload = () => (pending.current ??= load());
  const run = async () => {
    setBusy(true);
    setStatus(null);
    try {
      const pkg = await preload();
      pending.current = null;
      const result = await sendPackage(pkg);
      if (result === 'downloaded') setStatus(DOWNLOADED);
    } catch {
      pending.current = null;
      setStatus('Teilen hat nicht geklappt. Bitte noch einmal versuchen.');
    } finally {
      setBusy(false);
    }
  };
  return (
    <>
      <button
        type="button"
        onPointerDown={() => void preload().catch(() => {})}
        onClick={() => void run()}
        disabled={busy}
        className={className ?? 'inline-flex min-h-12 items-center gap-2 rounded-full bg-surface-2 px-5 font-medium hover:bg-border disabled:opacity-50'}
      >
        <Share2 size={20} aria-hidden />
        {label}
      </button>
      {status && (
        <p role="status" className="basis-full rounded-xl bg-surface-2 p-3 text-sm">
          {status}
        </p>
      )}
    </>
  );
}
