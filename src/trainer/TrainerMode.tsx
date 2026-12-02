import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { AlertTriangle, Check, ChevronLeft, ChevronRight, Eye, Gauge, Hand, ListChecks, Pause, Play, Rocket, Star, Target, Trophy, X, Zap } from 'lucide-react';
import { db, type CookSession, type Recipe, type Step } from '../db/db';
import { formatMinutes, formatQuantity } from '../recipes/format';
import { Ingredients } from '../recipes/RecipePage';
import { useWakeLock } from '../timers/wakeLock';
import { useSettings } from '../settings/settings';
import { StepTimer } from '../timers/StepTimer';
import { TimerBar } from '../timers/TimerBar';
import { formatClock } from '../timers/timers';
import {
  currentStepSeconds,
  finishClock,
  formatDelta,
  goToStep,
  pauseClock,
  resumeClock,
  startClock,
  summarize,
  targetMinutes,
  totalSeconds,
  type Clock,
} from './stats';

export function TrainerMode() {
  const id = Number(useParams().id);
  const recipe = useLiveQuery(async () => (await db.recipes.get(id)) ?? null, [id]);
  const sessions = useLiveQuery(() => db.sessions.where('recipeId').equals(id).toArray(), [id]);
  if (recipe === undefined || sessions === undefined) return null;
  if (recipe === null || recipe.steps.length === 0) return <p className="p-6">Rezept nicht gefunden.</p>;
  return <Trainer recipe={recipe} sessions={sessions} />;
}

type Phase = { kind: 'briefing' } | { kind: 'training'; startedAt: number } | { kind: 'debrief'; startedAt: number; stepSeconds: number[] };

function Trainer({ recipe, sessions }: { recipe: Recipe; sessions: CookSession[] }) {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const servings = Number(params.get('portionen')) || recipe.servings;
  const [phase, setPhase] = useState<Phase>({ kind: 'briefing' });
  const exit = useCallback(() => navigate(`/rezept/${recipe.id}`, { replace: true }), [navigate, recipe.id]);
  useWakeLock(useSettings().keepAwake);

  return (
    <div
      className="flex h-full flex-col bg-bg"
      style={{
        paddingTop: 'env(safe-area-inset-top)',
        paddingBottom: 'env(safe-area-inset-bottom)',
        paddingLeft: 'env(safe-area-inset-left)',
        paddingRight: 'env(safe-area-inset-right)',
      }}
    >
      {phase.kind === 'briefing' && (
        <Briefing recipe={recipe} sessions={sessions} servings={servings} onExit={exit} onStart={() => setPhase({ kind: 'training', startedAt: Date.now() })} />
      )}
      {phase.kind === 'training' && (
        <Training
          recipe={recipe}
          servings={servings}
          onExit={exit}
          onFinish={(stepSeconds) => setPhase({ kind: 'debrief', startedAt: phase.startedAt, stepSeconds })}
        />
      )}
      {phase.kind === 'debrief' && (
        <Debrief recipe={recipe} sessions={sessions} startedAt={phase.startedAt} stepSeconds={phase.stepSeconds} onDone={exit} />
      )}
    </div>
  );
}

function TopBar({ title, sub, onExit, right }: { title: string; sub: ReactNode; onExit: () => void; right?: ReactNode }) {
  return (
    <header className="flex items-center gap-2 px-2 py-2 sm:px-4">
      <button type="button" onClick={onExit} aria-label="Kochtrainer beenden" className="grid size-11 place-items-center rounded-full hover:bg-surface">
        <X size={24} aria-hidden />
      </button>
      <div className="min-w-0 flex-1">
        <p className="truncate font-semibold">{title}</p>
        <p className="text-sm text-muted">{sub}</p>
      </div>
      {right}
    </header>
  );
}

function Card({ icon, title, children, tone = 'plain' }: { icon: ReactNode; title: string; children: ReactNode; tone?: 'plain' | 'warn' | 'accent' }) {
  const toneClass = tone === 'warn' ? 'bg-amber-500/10' : tone === 'accent' ? 'bg-accent/10' : 'bg-surface';
  return (
    <section className={`rounded-2xl p-4 ${toneClass}`}>
      <h3 className="mb-1.5 flex items-center gap-2 text-sm font-semibold tracking-wide text-muted uppercase">
        {icon}
        {title}
      </h3>
      <div className="leading-relaxed">{children}</div>
    </section>
  );
}

// ---------- Briefing ----------

function Briefing({
  recipe,
  sessions,
  servings,
  onExit,
  onStart,
}: {
  recipe: Recipe;
  sessions: CookSession[];
  servings: number;
  onExit: () => void;
  onStart: () => void;
}) {
  const t = recipe.trainer;
  const best = sessions.length ? Math.min(...sessions.map((s) => s.totalSeconds)) : undefined;
  const last = [...sessions].sort((a, b) => b.startedAt - a.startedAt)[0];
  const prep = t?.miseEnPlace.length ? t.miseEnPlace : recipe.ingredients.map((i) => [formatQuantity(i, servings / recipe.servings), i.name].filter(Boolean).join(' '));
  const [done, setDone] = useState<Set<number>>(new Set());
  const toggle = (i: number) => setDone((d) => new Set(d.has(i) ? [...d].filter((x) => x !== i) : [...d, i]));

  return (
    <>
      <TopBar title={recipe.title} sub="Kochtrainer · Vorbereitung" onExit={onExit} />
      <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-6 sm:px-8">
        <div className="mx-auto flex max-w-3xl flex-col gap-4">
          <div className="grid grid-cols-3 gap-2">
            <Stat icon={<Target size={18} aria-hidden />} label="Zielzeit" value={formatMinutes(targetMinutes(recipe))} />
            <Stat icon={<Trophy size={18} aria-hidden />} label="Bestzeit" value={best === undefined ? '–' : formatClock(best)} />
            <Stat icon={<Gauge size={18} aria-hidden />} label="Gekocht" value={`${sessions.length}×`} />
          </div>

          {last?.note && (
            <Card icon={<Rocket size={16} aria-hidden />} title="Dein Fokus heute" tone="accent">
              {last.note}
            </Card>
          )}

          {!t && (
            <p className="rounded-2xl bg-surface p-4 text-sm text-muted">
              Für dieses Rezept gibt es noch keine Trainer-Tipps. Ergänze sie über „Bearbeiten“ oder importiere das Rezept mit der aktuellen Prompt neu.
              Zeiten werden trotzdem gemessen.
            </p>
          )}

          {t && t.skills.length > 0 && (
            <div className="flex flex-wrap gap-2" aria-label="Trainierte Techniken">
              {t.skills.map((s) => (
                <span key={s} className="rounded-full bg-surface-2 px-3 py-1.5 text-sm font-medium">
                  {s}
                </span>
              ))}
            </div>
          )}

          <Card icon={<ListChecks size={16} aria-hidden />} title={t?.miseEnPlace.length ? 'Mise en place' : 'Zutaten bereitstellen'}>
            <p className="mb-2 text-sm text-muted">Erst alles vorbereiten, dann den Herd anschalten. Abhaken, was steht.</p>
            <ul className="flex flex-col">
              {prep.map((item, i) => (
                <li key={i}>
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={done.has(i)}
                    onClick={() => toggle(i)}
                    className="flex min-h-11 w-full items-center gap-3 rounded-xl px-1 text-left hover:bg-surface-2"
                  >
                    <span className={`grid size-6 shrink-0 place-items-center rounded-md border ${done.has(i) ? 'border-accent bg-accent text-accent-contrast' : 'border-border'}`}>
                      {done.has(i) && <Check size={16} aria-hidden />}
                    </span>
                    <span className={done.has(i) ? 'text-muted line-through' : ''}>{item}</span>
                  </button>
                </li>
              ))}
            </ul>
          </Card>

          {t && t.workflow.length > 0 && (
            <Card icon={<Zap size={16} aria-hidden />} title="Ablauf: so sparst du Zeit">
              <ul className="list-disc pl-5">
                {t.workflow.map((w) => (
                  <li key={w}>{w}</li>
                ))}
              </ul>
            </Card>
          )}
        </div>
      </div>
      <div className="p-3 sm:p-4">
        <button
          type="button"
          onClick={onStart}
          className="mx-auto flex min-h-14 w-full max-w-3xl items-center justify-center gap-2 rounded-2xl bg-accent text-lg font-semibold text-accent-contrast"
        >
          <Play size={22} aria-hidden />
          Training starten
        </button>
      </div>
    </>
  );
}

function Stat({ icon, label, value }: { icon: ReactNode; label: string; value: string }) {
  return (
    <div className="flex flex-col gap-1 rounded-2xl bg-surface p-3">
      <span className="flex items-center gap-1.5 text-xs text-muted">
        {icon}
        {label}
      </span>
      <span className="text-lg font-semibold tabular-nums">{value}</span>
    </div>
  );
}

// ---------- Training ----------

function useNow(active: boolean) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!active) return;
    const id = window.setInterval(() => setNow(Date.now()), 500);
    return () => window.clearInterval(id);
  }, [active]);
  return now;
}

export function CoachCards({ step }: { step: Step }) {
  const cards = [
    step.technique && { icon: <Hand size={16} aria-hidden />, title: 'Technik', text: step.technique, tone: 'plain' as const },
    step.mistake && { icon: <AlertTriangle size={16} aria-hidden />, title: 'Häufiger Fehler', text: step.mistake, tone: 'warn' as const },
    step.speed && { icon: <Zap size={16} aria-hidden />, title: 'Schneller werden', text: step.speed, tone: 'accent' as const },
    step.check && { icon: <Eye size={16} aria-hidden />, title: 'Woran du es erkennst', text: step.check, tone: 'plain' as const },
    !step.technique && step.tip && { icon: <Hand size={16} aria-hidden />, title: 'Tipp', text: step.tip, tone: 'plain' as const },
  ].filter((c) => !!c);
  if (!cards.length) return null;
  return (
    <div className="mt-6 grid gap-3 lg:grid-cols-2">
      {cards.map((c) => (
        <Card key={c.title} icon={c.icon} title={c.title} tone={c.tone}>
          {c.text}
        </Card>
      ))}
    </div>
  );
}

function Training({ recipe, servings, onExit, onFinish }: { recipe: Recipe; servings: number; onExit: () => void; onFinish: (stepSeconds: number[]) => void }) {
  const [clock, setClock] = useState<Clock>(() => startClock(recipe.steps.length, Date.now()));
  const [showIngredients, setShowIngredients] = useState(false);
  const running = clock.segmentStart !== undefined;
  const now = useNow(running);
  const index = clock.step;
  const step = recipe.steps[index]!;
  const last = recipe.steps.length - 1;

  const go = useCallback((d: number) => setClock((c) => goToStep(c, Math.min(last, Math.max(0, c.step + d)), Date.now())), [last]);
  const toggle = () => setClock((c) => (c.segmentStart === undefined ? resumeClock(c, Date.now()) : pauseClock(c, Date.now())));

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') go(1);
      else if (e.key === 'ArrowLeft') go(-1);
      else return;
      e.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [go]);

  return (
    <>
      <TopBar
        title={recipe.title}
        sub={
          <span className="tabular-nums">
            Schritt {index + 1} von {recipe.steps.length} · Gesamt {formatClock(totalSeconds(clock, now))}
            {!running && ' · pausiert'}
          </span>
        }
        onExit={onExit}
        right={
          <div className="flex gap-1">
            <button
              type="button"
              onClick={toggle}
              aria-label={running ? 'Training pausieren' : 'Training fortsetzen'}
              className="grid size-11 place-items-center rounded-full bg-surface-2"
            >
              {running ? <Pause size={18} aria-hidden /> : <Play size={18} aria-hidden />}
            </button>
            <button
              type="button"
              aria-pressed={showIngredients}
              aria-label="Zutaten"
              onClick={() => setShowIngredients((s) => !s)}
              className={`grid size-11 place-items-center rounded-full lg:hidden ${showIngredients ? 'bg-accent text-accent-contrast' : 'bg-surface-2'}`}
            >
              <ListChecks size={18} aria-hidden />
            </button>
          </div>
        }
      />
      <div className="h-1 bg-surface-2" aria-hidden>
        <div className="h-full bg-accent transition-[width]" style={{ width: `${((index + 1) / recipe.steps.length) * 100}%` }} />
      </div>

      <div className="flex min-h-0 flex-1">
        <aside className={`${showIngredients ? 'block' : 'hidden'} w-full overflow-y-auto border-border p-4 sm:p-6 lg:block lg:w-80 lg:shrink-0 lg:border-r`}>
          <h2 className="mb-2 text-lg font-semibold">Zutaten für {servings}</h2>
          <Ingredients recipe={recipe} factor={servings / recipe.servings} />
        </aside>
        <section className={`${showIngredients ? 'hidden' : 'block'} min-w-0 flex-1 overflow-y-auto px-5 py-6 sm:px-10 lg:block`} aria-live="polite">
          <div className="mx-auto w-full max-w-3xl">
            <div className="mb-3 flex items-baseline justify-between gap-3">
              <p className="text-sm font-semibold tracking-widest text-accent uppercase">Schritt {index + 1}</p>
              <p className="text-sm text-muted tabular-nums" aria-label="Zeit für diesen Schritt">
                {formatClock(currentStepSeconds(clock, now))}
              </p>
            </div>
            <p className="text-2xl leading-snug sm:text-3xl">{step.text}</p>
            {step.minutes ? (
              <StepTimer key={index} recipeId={recipe.id} recipeTitle={recipe.title} step={index} stepText={step.text} minutes={step.minutes} />
            ) : null}
            <CoachCards step={step} />
          </div>
        </section>
      </div>

      <TimerBar className="shrink-0 border-t border-border" />
      <nav className="grid grid-cols-2 gap-3 p-3 sm:p-4" aria-label="Schritte">
        <button
          type="button"
          onClick={() => go(-1)}
          disabled={index === 0}
          className="flex min-h-14 items-center justify-center gap-2 rounded-2xl bg-surface-2 text-lg font-medium disabled:opacity-30"
        >
          <ChevronLeft size={24} aria-hidden />
          Zurück
        </button>
        {index < last ? (
          <button type="button" onClick={() => go(1)} className="flex min-h-14 items-center justify-center gap-2 rounded-2xl bg-accent text-lg font-semibold text-accent-contrast">
            Weiter
            <ChevronRight size={24} aria-hidden />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => onFinish(finishClock(clock, Date.now()))}
            className="min-h-14 rounded-2xl bg-accent text-lg font-semibold text-accent-contrast"
          >
            Fertig
          </button>
        )}
      </nav>
    </>
  );
}

// ---------- Debrief ----------

function Debrief({
  recipe,
  sessions,
  startedAt,
  stepSeconds,
  onDone,
}: {
  recipe: Recipe;
  sessions: CookSession[];
  startedAt: number;
  stepSeconds: number[];
  onDone: () => void;
}) {
  const s = summarize(recipe, stepSeconds, sessions);
  const [rating, setRating] = useState(0);
  const [note, setNote] = useState('');
  const max = Math.max(...stepSeconds, 1);
  const slow = s.slowestStep === undefined ? undefined : recipe.steps[s.slowestStep];

  const save = async () => {
    await db.sessions.add({
      recipeId: recipe.id,
      startedAt,
      totalSeconds: s.total,
      stepSeconds,
      ...(rating ? { rating } : {}),
      ...(note.trim() ? { note: note.trim() } : {}),
    } as CookSession);
    onDone();
  };

  return (
    <>
      <TopBar title={recipe.title} sub="Kochtrainer · Auswertung" onExit={onDone} />
      <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-6 sm:px-8">
        <div className="mx-auto flex max-w-3xl flex-col gap-4">
          <div className="rounded-2xl bg-surface p-5 text-center">
            {s.isBest && sessions.length > 0 && (
              <p className="mb-1 flex items-center justify-center gap-2 font-semibold text-accent">
                <Trophy size={18} aria-hidden />
                Neue Bestzeit
              </p>
            )}
            <p className="text-5xl font-semibold tabular-nums">{formatClock(s.total)}</p>
            <ul className="mt-3 flex flex-wrap justify-center gap-x-5 gap-y-1 text-sm text-muted">
              {s.vsTarget !== undefined && (
                <li>
                  Zielzeit {formatMinutes(targetMinutes(recipe))}: <span className={s.vsTarget <= 0 ? 'text-ok' : 'text-warn'}>{formatDelta(s.vsTarget)}</span>
                </li>
              )}
              {s.best !== undefined && (
                <li>
                  Bestzeit {formatClock(s.best)}: <span className={s.vsBest! <= 0 ? 'text-ok' : 'text-warn'}>{formatDelta(s.vsBest!)}</span>
                </li>
              )}
              {s.last && <li>Letztes Mal {formatClock(s.last.totalSeconds)}</li>}
            </ul>
          </div>

          <Card icon={<Gauge size={16} aria-hidden />} title="Zeit pro Schritt">
            <ol className="flex flex-col gap-2">
              {stepSeconds.map((sec, i) => (
                <li key={i} className="grid grid-cols-[1.5rem_1fr_3.5rem] items-center gap-2 text-sm">
                  <span className={`font-semibold ${i === s.slowestStep ? 'text-accent' : 'text-muted'}`}>{i + 1}</span>
                  <span className="min-w-0">
                    <span className="block truncate">{recipe.steps[i]?.text}</span>
                    <span className="mt-1 block h-1.5 rounded-full bg-surface-2">
                      <span className={`block h-full rounded-full ${i === s.slowestStep ? 'bg-accent' : 'bg-muted/50'}`} style={{ width: `${(sec / max) * 100}%` }} />
                    </span>
                  </span>
                  <span className="text-right tabular-nums">{formatClock(sec)}</span>
                </li>
              ))}
            </ol>
          </Card>

          {slow && (
            <Card icon={<Zap size={16} aria-hidden />} title={`Hier steckt die meiste Zeit: Schritt ${s.slowestStep! + 1}`} tone="accent">
              {slow.speed ?? slow.technique ?? 'Schau dir diesen Schritt vor dem nächsten Mal genauer an und bereite dafür mehr vor.'}
            </Card>
          )}

          {recipe.trainer && recipe.trainer.progression.length > 0 && (
            <Card icon={<Rocket size={16} aria-hidden />} title="Nächste Stufe">
              <ul className="list-disc pl-5">
                {recipe.trainer.progression.map((p) => (
                  <li key={p}>{p}</li>
                ))}
              </ul>
            </Card>
          )}

          <div className="flex flex-col gap-2 rounded-2xl bg-surface p-4">
            <span className="text-sm font-semibold text-muted">Wie ist es geworden?</span>
            <div role="radiogroup" aria-label="Bewertung" className="flex gap-1">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  role="radio"
                  aria-checked={rating === n}
                  aria-label={`${n} von 5`}
                  onClick={() => setRating(n)}
                  className="grid size-11 place-items-center rounded-full hover:bg-surface-2"
                >
                  <Star size={26} aria-hidden className={n <= rating ? 'fill-accent text-accent' : 'text-muted'} />
                </button>
              ))}
            </div>
            <label className="mt-2 flex flex-col gap-1">
              <span className="text-sm font-semibold text-muted">Was machst du nächstes Mal besser?</span>
              <textarea
                value={note}
                onChange={(e) => setNote(e.target.value)}
                rows={3}
                placeholder="z. B. Zwiebeln vorher schneiden, Pfanne heißer"
                className="rounded-xl border border-border bg-bg p-3 outline-none focus:border-accent"
              />
              <span className="text-xs text-muted">Wird dir beim nächsten Training als Fokus angezeigt.</span>
            </label>
          </div>
        </div>
      </div>
      <div className="mx-auto grid w-full max-w-3xl grid-cols-[auto_1fr] gap-3 p-3 sm:p-4">
        <button type="button" onClick={onDone} className="min-h-14 rounded-2xl px-5 text-muted hover:bg-surface">
          Verwerfen
        </button>
        <button type="button" onClick={() => void save()} className="min-h-14 rounded-2xl bg-accent text-lg font-semibold text-accent-contrast">
          Speichern
        </button>
      </div>
    </>
  );
}
