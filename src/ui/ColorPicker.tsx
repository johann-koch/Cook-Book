import { useState } from 'react';
import { Check, Plus, Trash2 } from 'lucide-react';
import { MAX_CUSTOM_COLORS, STANDARD_COLORS, normalizeHex, textOn } from './colors';
import { updateSettings, useSettings } from '../settings/settings';

/**
 * Standard colors plus the user's own list (shared by accent and cookbook covers).
 * Own colors come from the system color picker or a typed code like #3a7bd5.
 */
export function ColorPicker({ label, value, onChange }: { label: string; value: string; onChange: (hex: string) => void }) {
  const { customColors } = useSettings();
  const [code, setCode] = useState('');
  const [picked, setPicked] = useState(value);
  const typed = normalizeHex(code);
  const id = label.replace(/\W+/g, '-').toLowerCase();

  const add = (hex: string) => {
    if (!customColors.includes(hex) && !STANDARD_COLORS.some((c) => c.hex === hex)) {
      updateSettings({ customColors: [...customColors, hex].slice(-MAX_CUSTOM_COLORS) });
    }
    onChange(hex);
    setCode('');
  };
  const isCustom = customColors.includes(value);

  return (
    <div className="flex flex-col gap-3">
      <Swatches label={`${label}: Standardfarben`} heading="Standardfarben" colors={STANDARD_COLORS.map((c) => ({ hex: c.hex, name: c.name }))} value={value} onChange={onChange} />
      <div className="flex flex-col gap-2">
        {customColors.length > 0 && (
          <Swatches label={`${label}: Eigene Farben`} heading="Eigene Farben" colors={customColors.map((hex) => ({ hex, name: hex }))} value={value} onChange={onChange} />
        )}
        {customColors.length === 0 && <p className="text-sm text-muted">Eigene Farben: noch keine. Wähle unten eine beliebige Farbe oder gib einen Farbcode ein.</p>}
        <div className="flex flex-wrap items-center gap-2">
          <label className="relative grid size-11 shrink-0 cursor-pointer place-items-center overflow-hidden rounded-xl border border-border" style={{ background: picked }}>
            <span className="sr-only">Farbe frei wählen</span>
            <input
              type="color"
              value={picked}
              // The system picker fills the code field; "Hinzufügen" saves it, the same way as a typed code.
              onChange={(e) => {
                setPicked(e.target.value);
                setCode(e.target.value);
              }}
              className="absolute inset-0 size-full cursor-pointer opacity-0"
            />
            <Plus size={18} aria-hidden style={{ color: textOn(picked) }} />
          </label>
          <form
            className="flex min-w-0 flex-1 gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              if (typed) add(typed);
            }}
          >
            <label className="min-w-0 flex-1">
              <span className="sr-only">Farbcode für {label}</span>
              <input
                id={`${id}-code`}
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="#3a7bd5"
                spellCheck={false}
                autoCapitalize="off"
                aria-invalid={code !== '' && !typed}
                className="min-h-11 w-full min-w-0 rounded-xl border border-border bg-bg px-3 font-mono text-base outline-none focus:border-accent aria-[invalid=true]:border-danger"
              />
            </label>
            <button
              type="submit"
              disabled={!typed}
              className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full bg-surface-2 px-4 text-sm font-medium hover:bg-border disabled:opacity-50"
            >
              {typed && <span aria-hidden className="size-4 rounded-full border border-border" style={{ background: typed }} />}
              Hinzufügen
            </button>
          </form>
        </div>
        {isCustom && (
          <button
            type="button"
            onClick={() => updateSettings({ customColors: customColors.filter((c) => c !== value) })}
            className="inline-flex min-h-11 items-center gap-2 self-start rounded-full px-3 text-sm text-muted hover:bg-surface-2 hover:text-text"
          >
            <Trash2 size={16} aria-hidden />
            {value} aus eigenen Farben entfernen
          </button>
        )}
      </div>
    </div>
  );
}

function Swatches({
  label,
  heading,
  colors,
  value,
  onChange,
}: {
  label: string;
  heading: string;
  colors: { hex: string; name: string }[];
  value: string;
  onChange: (hex: string) => void;
}) {
  return (
    <div className="flex flex-col gap-1">
      <span className="text-xs text-muted">{heading}</span>
      <div role="radiogroup" aria-label={label} className="grid grid-cols-[repeat(auto-fill,minmax(2.75rem,1fr))] gap-2">
        {colors.map((c) => (
          <button
            key={c.hex}
            type="button"
            role="radio"
            aria-checked={value === c.hex}
            aria-label={c.name}
            title={c.name === c.hex ? c.hex : `${c.name} ${c.hex}`}
            onClick={() => onChange(c.hex)}
            className={`grid h-11 place-items-center rounded-xl ${value === c.hex ? 'ring-2 ring-text ring-offset-2 ring-offset-surface' : ''}`}
            style={{ background: c.hex }}
          >
            {value === c.hex && <Check size={20} strokeWidth={3} aria-hidden style={{ color: textOn(c.hex) }} />}
          </button>
        ))}
      </div>
    </div>
  );
}
