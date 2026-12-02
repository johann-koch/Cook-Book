import { useEffect, useState } from 'react';
import { Download, Share, X } from 'lucide-react';
import { canPromptInstall, isApple, isInstalled, onInstallChange, promptInstall } from './install';

export const INSTALL_HINT_DISMISSED = 'install-hint-dismissed';
const DISMISSED = INSTALL_HINT_DISMISSED;

/**
 * Explains how to install. Matters most on iPhone/iPad: only installed apps keep their data for sure.
 * `always` shows it even after "Später" (on the data page).
 */
export function InstallHint({ always = false }: { always?: boolean }) {
  const [, rerender] = useState(0);
  const [dismissed, setDismissed] = useState(() => localStorage.getItem(DISMISSED) === '1');
  useEffect(() => onInstallChange(() => rerender((n) => n + 1)), []);

  if (isInstalled() || (dismissed && !always)) return null;
  const apple = isApple();
  const prompt = canPromptInstall();

  return (
    <section aria-label="App installieren" className="relative mb-6 rounded-2xl bg-surface p-5 pr-14">
      {!always && (
        <button
          type="button"
          aria-label="Hinweis ausblenden"
          onClick={() => (localStorage.setItem(DISMISSED, '1'), setDismissed(true))}
          className="absolute top-2 right-2 grid size-11 place-items-center rounded-full text-muted hover:bg-surface-2 hover:text-text"
        >
          <X size={20} aria-hidden />
        </button>
      )}
      <h2 className="text-lg font-semibold">Als App installieren</h2>
      <p className="mt-1 text-muted">Startet wie eine App, funktioniert offline und deine Rezepte bleiben sicher gespeichert.</p>
      {apple ? (
        <ol className="mt-3 list-decimal space-y-1 pl-5">
          <li>
            In Safari unten (iPad: oben rechts) auf <Share size={16} aria-label="Teilen" className="inline align-text-bottom" /> <b>Teilen</b> tippen.
          </li>
          <li>
            <b>Zum Home-Bildschirm</b> wählen und <b>Hinzufügen</b> tippen.
          </li>
          <li>Die App ab jetzt über das neue Symbol öffnen.</li>
        </ol>
      ) : prompt ? (
        <button
          type="button"
          onClick={() => void promptInstall()}
          className="mt-3 inline-flex min-h-12 items-center gap-2 rounded-full bg-accent px-6 font-semibold text-accent-contrast hover:brightness-110"
        >
          <Download size={20} aria-hidden />
          Installieren
        </button>
      ) : (
        <p className="mt-3">
          Im Browsermenü <b>App installieren</b> oder <b>Zum Startbildschirm hinzufügen</b> wählen. Am PC gibt es dafür oft ein Symbol rechts in der
          Adressleiste.
        </p>
      )}
    </section>
  );
}
