import { DAY_SHORT, type WeekPlan } from '../db/db';
import { planColor, textOn } from '../ui/colors';
import { ALL_DAYS } from './days';

/**
 * Playlist-style cover: the plan color with a small week strip, cooking days filled.
 * With `showName` the name sits at the bottom like on an album cover.
 */
export function PlanCover({ plan, className = '', showName = true }: { plan: WeekPlan; className?: string; showName?: boolean }) {
  const color = planColor(plan);
  const ink = textOn(color);
  return (
    <span
      aria-hidden
      className={`flex aspect-square flex-col justify-between rounded-xl p-3 shadow-lg ${className}`}
      style={{ background: `linear-gradient(140deg, ${color}, ${color}99)`, color: ink }}
    >
      <span className="grid grid-cols-7 gap-1">
        {ALL_DAYS.map((d) => {
          const on = plan.days.includes(d);
          return (
            <span key={d} className="flex flex-col items-center gap-1">
              <span className="text-[0.6rem] leading-none font-semibold opacity-70">{DAY_SHORT[d]!.charAt(0)}</span>
              <span className="aspect-square w-full max-w-4 rounded-full" style={{ background: ink, opacity: on ? 0.85 : 0.2 }} />
            </span>
          );
        })}
      </span>
      {showName && <span className="text-lg leading-tight font-bold break-words">{plan.name}</span>}
    </span>
  );
}
