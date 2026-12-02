import { useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Check, ChevronRight, Minus, Play, Plus } from 'lucide-react';
import { previewTone } from '../timers/alarm';
import { askNotificationPermission, notificationsSupported } from '../timers/notify';
import { INSTALL_HINT_DISMISSED } from '../pwa/InstallHint';
import { Page } from '../ui/ui';
import { ACCENTS, FONT_SIZES, RING_INTERVALS, THEMES, TONES, updateSettings, useSettings } from './settings';

export function SettingsPage() {
  const s = useSettings();
  return (
    <Page>
      <h1 className="mb-6 text-3xl font-bold tracking-tight">Einstellungen</h1>
      <div className="flex max-w-2xl flex-col gap-8">
        <Group title="Darstellung">
          <Choice label="Farbschema" options={THEMES} value={s.theme} onChange={(theme) => updateSettings({ theme })} />
          <div>
            <p id="accent-label" className="mb-2 text-sm text-muted">
              Akzentfarbe
            </p>
            <div role="radiogroup" aria-labelledby="accent-label" className="flex flex-wrap gap-3">
              {ACCENTS.map((a) => (
                <button
                  key={a.id}
                  type="button"
                  role="radio"
                  aria-checked={s.accent === a.id}
                  aria-label={a.label}
                  title={a.label}
                  onClick={() => updateSettings({ accent: a.id })}
                  className={`grid size-12 place-items-center rounded-full ${s.accent === a.id ? 'ring-2 ring-text ring-offset-2 ring-offset-bg' : ''}`}
                  style={{ background: a.swatch }}
                >
                  {s.accent === a.id && <Check size={22} strokeWidth={3} className="text-black/70" aria-hidden />}
                </button>
              ))}
            </div>
          </div>
          <Choice label="Schriftgröße" options={FONT_SIZES} value={s.fontSize} onChange={(fontSize) => updateSettings({ fontSize })} />
        </Group>

        <Group title="Timer">
          <div>
            <p id="tone-label" className="mb-2 text-sm text-muted">
              Weckerton (antippen zum Anhören)
            </p>
            <div role="radiogroup" aria-labelledby="tone-label" className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {TONES.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  role="radio"
                  aria-checked={s.tone === t.id}
                  onClick={() => (updateSettings({ tone: t.id }), previewTone(t.id))}
                  className={`flex min-h-12 items-center gap-3 rounded-xl px-4 text-left font-medium ${
                    s.tone === t.id ? 'bg-accent text-accent-contrast' : 'bg-surface hover:bg-surface-2'
                  }`}
                >
                  <Play size={18} aria-hidden className="shrink-0" />
                  <span className="min-w-0 flex-1">{t.label}</span>
                  {s.tone === t.id && <Check size={18} aria-hidden />}
                </button>
              ))}
            </div>
          </div>
          <Choice
            label="Abgelaufenen Timer wiederholen alle"
            options={RING_INTERVALS.map((sec) => ({ id: sec, label: `${sec} s` }))}
            value={s.ringEvery}
            onChange={(ringEvery) => updateSettings({ ringEvery })}
          />
          <Notifications />
        </Group>

        <Group title="Kochen">
          <Toggle
            label="Tipps immer aufgeklappt"
            hint="Anfänger-Tipps im Rezept und im Kochmodus gleich zeigen."
            checked={s.tipsOpen}
            onChange={(tipsOpen) => updateSettings({ tipsOpen })}
          />
          <Toggle
            label="Bildschirm im Kochmodus anlassen"
            hint="Gilt für Kochmodus und Kochtrainer. Laufende Timer halten den Bildschirm immer an."
            checked={s.keepAwake}
            onChange={(keepAwake) => updateSettings({ keepAwake })}
          />
        </Group>

        <Group title="Wochenplan">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="font-medium">Personen in neuen Plänen</p>
              <p className="text-sm text-muted">Bestehende Pläne behalten ihre Zahl.</p>
            </div>
            <div className="flex items-center rounded-full bg-surface" role="group" aria-label="Personen in neuen Plänen">
              <button
                type="button"
                aria-label="Weniger Personen"
                disabled={s.planServings <= 1}
                onClick={() => updateSettings({ planServings: s.planServings - 1 })}
                className="grid size-12 place-items-center rounded-full disabled:opacity-30"
              >
                <Minus size={18} aria-hidden />
              </button>
              <span className="w-8 text-center font-semibold" aria-live="polite">
                {s.planServings}
              </span>
              <button
                type="button"
                aria-label="Mehr Personen"
                disabled={s.planServings >= 20}
                onClick={() => updateSettings({ planServings: s.planServings + 1 })}
                className="grid size-12 place-items-center rounded-full disabled:opacity-30"
              >
                <Plus size={18} aria-hidden />
              </button>
            </div>
          </div>
        </Group>

        <Group title="Sprache">
          <p>Deutsch. Englisch folgt mit einem späteren Update, dann ist die Sprache hier wählbar.</p>
        </Group>

        <Group title="Sonstiges">
          <ResetHints />
          <Link to="/daten" className="flex min-h-12 items-center justify-between gap-3 rounded-xl bg-surface px-4 font-medium hover:bg-surface-2">
            Daten & Sicherung
            <ChevronRight size={20} aria-hidden className="text-muted" />
          </Link>
        </Group>
      </div>
    </Page>
  );
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section aria-labelledby={`g-${title}`} className="flex flex-col gap-5">
      <h2 id={`g-${title}`} className="text-xl font-semibold">
        {title}
      </h2>
      {children}
    </section>
  );
}

function Choice<T extends string | number>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: readonly { id: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
}) {
  const id = `c-${label.replace(/\W+/g, '-')}`;
  return (
    <div>
      <p id={id} className="mb-2 text-sm text-muted">
        {label}
      </p>
      <div role="radiogroup" aria-labelledby={id} className="flex flex-wrap gap-2">
        {options.map((o) => (
          <button
            key={o.id}
            type="button"
            role="radio"
            aria-checked={value === o.id}
            onClick={() => onChange(o.id)}
            className={`min-h-11 rounded-full px-4 text-sm font-medium ${value === o.id ? 'bg-accent text-accent-contrast' : 'bg-surface hover:bg-surface-2'}`}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}

function Toggle({ label, hint, checked, onChange }: { label: string; hint: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex min-h-12 cursor-pointer items-center justify-between gap-4">
      <span className="min-w-0">
        <span className="block font-medium">{label}</span>
        <span className="block text-sm text-muted">{hint}</span>
      </span>
      <input type="checkbox" role="switch" checked={checked} onChange={(e) => onChange(e.target.checked)} className="peer sr-only" />
      <span
        aria-hidden
        className="relative h-8 w-14 shrink-0 rounded-full border border-border bg-surface-2 transition-colors peer-checked:border-accent peer-checked:bg-accent peer-focus-visible:outline-2 peer-focus-visible:outline-accent after:absolute after:top-[3px] after:left-1 after:size-6 after:rounded-full after:bg-muted after:transition-transform peer-checked:after:translate-x-6 peer-checked:after:bg-accent-contrast"
      />
    </label>
  );
}

function Notifications() {
  const [permission, setPermission] = useState(() => (notificationsSupported() ? Notification.permission : 'unsupported'));
  const text = {
    granted: 'Erlaubt: Ein abgelaufener Timer meldet sich auch, wenn die App im Hintergrund ist.',
    denied: 'Blockiert. Erlauben lässt es sich nur in den Einstellungen des Browsers oder Geräts (Mitteilungen für diese Seite).',
    default: 'Noch nicht erlaubt. Ohne Erlaubnis klingelt ein Timer nur, solange die App offen ist.',
    unsupported: 'Dieser Browser kann keine Mitteilungen zeigen. Auf dem iPhone oder iPad geht es erst, wenn die App installiert ist.',
  }[permission];
  return (
    <div className="flex flex-col gap-2">
      <p className="font-medium">Mitteilungen</p>
      <p className="text-sm text-muted">{text}</p>
      {permission === 'default' && (
        <button
          type="button"
          onClick={async () => {
            await askNotificationPermission();
            setPermission(Notification.permission);
          }}
          className="min-h-11 self-start rounded-full bg-surface px-4 text-sm font-medium hover:bg-surface-2"
        >
          Mitteilungen erlauben
        </button>
      )}
    </div>
  );
}

function ResetHints() {
  const [done, setDone] = useState(false);
  return (
    <div className="flex flex-wrap items-center gap-3">
      <button
        type="button"
        onClick={() => (localStorage.removeItem(INSTALL_HINT_DISMISSED), setDone(true))}
        className="min-h-11 rounded-full bg-surface px-4 text-sm font-medium hover:bg-surface-2"
      >
        Ausgeblendete Hinweise wieder zeigen
      </button>
      {done && (
        <span role="status" className="text-sm text-muted">
          Erledigt.
        </span>
      )}
    </div>
  );
}
