import { InstallHint } from '../pwa/InstallHint';
import { useEffect, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Link } from 'react-router-dom';
import { FileUp, HardDrive } from 'lucide-react';
import { db } from '../db/db';
import { BackButton, Page } from '../ui/ui';
import { ShareButton } from './ShareButton';
import { exportBackup } from './package';

const LAST_BACKUP = 'last-backup';

export function DataPage() {
  const counts = useLiveQuery(async () => ({ recipes: await db.recipes.count(), books: await db.cookbooks.count(), plans: await db.plans.count() }), []);
  const [persisted, setPersisted] = useState<boolean | null>(null);
  const [last, setLast] = useState(() => localStorage.getItem(LAST_BACKUP));
  useEffect(() => {
    void navigator.storage?.persisted?.().then(setPersisted, () => setPersisted(null));
  }, []);

  const backup = async () => {
    const pkg = await exportBackup();
    const now = new Date().toLocaleDateString('de-DE');
    localStorage.setItem(LAST_BACKUP, now);
    setLast(now);
    return pkg;
  };

  return (
    <Page>
      <BackButton />
      <h1 className="mt-2 mb-6 text-3xl font-bold tracking-tight">Daten & Sicherung</h1>
      <InstallHint always />

      <section className="mb-6 rounded-2xl bg-surface p-5">
        <h2 className="flex items-center gap-2 text-lg font-semibold">
          <HardDrive size={20} aria-hidden />
          Auf diesem Gerät
        </h2>
        <p className="mt-1 text-muted">
          {counts ? `${counts.recipes} Rezepte, ${counts.books} Kochbücher, ${counts.plans} Wochenpläne.` : ' '} Alles bleibt auf diesem Gerät, es gibt
          keinen Server.
        </p>
        {persisted === false && (
          <p className="mt-2 text-sm text-amber-200">
            Der Browser darf die Daten bei Speichermangel löschen. Installiere die App auf dem Startbildschirm und erstelle regelmäßig eine Sicherung.
          </p>
        )}
      </section>

      <section className="mb-6 rounded-2xl bg-surface p-5">
        <h2 className="text-lg font-semibold">Sicherung erstellen</h2>
        <p className="mt-1 mb-4 text-muted">
          Eine Datei mit allem: Rezepte, Kochbücher, Wochenpläne, Einkaufslisten und Trainingszeiten. Speichere sie in deiner Cloud, schick sie dir per
          Mail oder übertrage sie auf ein neues Gerät.
          {last && ` Letzte Sicherung: ${last}.`}
        </p>
        <div className="flex flex-wrap gap-2">
          <ShareButton
            load={backup}
            label="Sicherung erstellen"
            className="inline-flex min-h-12 items-center gap-2 rounded-full bg-accent px-6 font-semibold text-accent-contrast hover:brightness-110 disabled:opacity-50"
          />
        </div>
      </section>

      <section className="rounded-2xl bg-surface p-5">
        <h2 className="text-lg font-semibold">Sicherung oder geteilte Datei einspielen</h2>
        <p className="mt-1 mb-4 text-muted">Beim Einspielen einer Sicherung wählst du, ob ergänzt oder alles ersetzt wird.</p>
        <Link to="/datei" className="inline-flex min-h-12 items-center gap-2 rounded-full bg-surface-2 px-5 font-medium hover:bg-border">
          <FileUp size={20} aria-hidden />
          Datei importieren
        </Link>
      </section>
    </Page>
  );
}
