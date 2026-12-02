import { useEffect, useId, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';

/** Modal: bottom sheet on phones, centered dialog from sm upwards. Esc and backdrop close it. */
export function Sheet({ title, onClose, children, footer }: { title: string; onClose: () => void; children: ReactNode; footer?: ReactNode }) {
  const titleId = useId();
  const panel = useRef<HTMLDivElement>(null);

  // Latest onClose without re-running the effect: re-running would move focus out of the field being typed in.
  const close = useRef(onClose);
  close.current = onClose;

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    if (!panel.current?.contains(document.activeElement)) panel.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close.current();
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      previous?.focus?.();
    };
  }, []);

  return createPortal(
    <div className="fixed inset-0 z-40 flex items-end justify-center sm:items-center sm:p-6">
      <div className="absolute inset-0 bg-black/60" onClick={onClose} aria-hidden />
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className="relative flex max-h-[92dvh] w-full flex-col rounded-t-3xl bg-surface outline-none sm:max-h-[85dvh] sm:max-w-lg sm:rounded-3xl"
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
      >
        <header className="flex items-center gap-2 py-2 pr-2 pl-5">
          <h2 id={titleId} className="min-w-0 flex-1 truncate text-lg font-semibold">
            {title}
          </h2>
          <button type="button" onClick={onClose} aria-label="Schließen" className="grid size-11 place-items-center rounded-full hover:bg-surface-2">
            <X size={22} aria-hidden />
          </button>
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-5">{children}</div>
        {footer && <div className="border-t border-border px-5 py-3">{footer}</div>}
      </div>
    </div>,
    document.body,
  );
}

/** Destructive action that needs a second tap. */
export function ConfirmButton({
  icon,
  label,
  confirmLabel,
  active,
  onAsk,
  onConfirm,
}: {
  icon: ReactNode;
  label: string;
  confirmLabel: string;
  active: boolean;
  onAsk: () => void;
  onConfirm: () => void;
}) {
  return (
    <button
      type="button"
      onClick={active ? onConfirm : onAsk}
      className={`flex min-h-12 items-center gap-3 rounded-xl px-2 text-left ${active ? 'bg-red-600 font-semibold text-white' : 'text-danger hover:bg-surface-2'}`}
    >
      {icon}
      {active ? confirmLabel : label}
    </button>
  );
}
