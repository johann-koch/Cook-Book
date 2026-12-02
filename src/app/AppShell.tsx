import { NavLink, Outlet } from 'react-router-dom';
import { BookOpen, CalendarDays, Home, PlusCircle, Search, Settings, type LucideIcon, ShoppingCart } from 'lucide-react';
import { UpdatePrompt } from '../pwa/UpdatePrompt';
import { TimerBar } from '../timers/TimerBar';

interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  /** Only in the side rail; on phones it sits in the page headers, five tabs is the most that fits at 280 px. */
  railOnly?: boolean;
}

export const NAV_ITEMS: NavItem[] = [
  { to: '/', label: 'Start', icon: Home },
  { to: '/bibliothek', label: 'Bibliothek', icon: BookOpen },
  { to: '/rezepte', label: 'Rezepte', icon: Search },
  { to: '/plaene', label: 'Wochenplan', icon: CalendarDays },
  { to: '/einkauf', label: 'Einkauf', icon: ShoppingCart },
  { to: '/neu', label: 'Hinzufügen', icon: PlusCircle, railOnly: true },
];

const linkClass = ({ isActive }: { isActive: boolean }) =>
  `flex min-h-11 min-w-11 items-center gap-3 rounded-xl px-3 transition-colors ${
    isActive ? 'text-text' : 'text-muted hover:text-text'
  }`;

/** Bottom tab bar on narrow screens, side rail from md upwards. */
export function AppShell() {
  return (
    <div className="flex h-full flex-col md:flex-row">
      <nav
        aria-label="Hauptnavigation"
        className="hidden shrink-0 flex-col gap-1 border-r border-border bg-bg px-3 md:flex md:w-20 lg:w-56"
        style={{ paddingTop: 'max(1.5rem, env(safe-area-inset-top))', paddingLeft: 'max(0.75rem, env(safe-area-inset-left))' }}
      >
        <div className="mb-6 hidden px-3 text-lg font-bold tracking-tight lg:block">Kochbuch</div>
        {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
          <NavLink key={to} to={to} end={to === '/'} className={linkClass} title={label}>
            <Icon size={22} aria-hidden className="shrink-0" />
            <span className="hidden font-medium lg:inline">{label}</span>
            <span className="sr-only lg:hidden">{label}</span>
          </NavLink>
        ))}
        <NavLink to="/einstellungen" className={(a) => `${linkClass(a)} mt-auto mb-4`} title="Einstellungen">
          <Settings size={22} aria-hidden className="shrink-0" />
          <span className="hidden font-medium lg:inline">Einstellungen</span>
          <span className="sr-only lg:hidden">Einstellungen</span>
        </NavLink>
      </nav>

      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        <main
          className="min-h-0 flex-1 overflow-y-auto"
          style={{ paddingTop: 'env(safe-area-inset-top)', paddingRight: 'env(safe-area-inset-right)' }}
        >
          <Outlet />
        </main>
        <TimerBar className="shrink-0 border-t border-border bg-bg" />
      </div>

      <nav
        aria-label="Hauptnavigation"
        className="flex shrink-0 justify-around border-t border-border bg-bg md:hidden"
        style={{ paddingBottom: 'env(safe-area-inset-bottom)', paddingLeft: 'env(safe-area-inset-left)', paddingRight: 'env(safe-area-inset-right)' }}
      >
        {NAV_ITEMS.filter((i) => !i.railOnly).map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) =>
              `flex min-h-14 min-w-0 flex-1 flex-col items-center justify-center gap-0.5 text-xs ${isActive ? 'text-text' : 'text-muted'}`
            }
          >
            <Icon size={22} aria-hidden />
            <span className="max-w-full truncate px-0.5">{label}</span>
          </NavLink>
        ))}
      </nav>
      <UpdatePrompt />
    </div>
  );
}
