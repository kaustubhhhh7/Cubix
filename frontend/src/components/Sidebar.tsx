import { NavLink } from 'react-router-dom';
import {
  Box,
  Cuboid,
  FolderKanban,
  GitCompareArrows,
  LayoutDashboard,
  LineChart,
  Package,
  Settings,
  X,
} from 'lucide-react';
import { cn } from '../utils/cn';

interface SidebarProps {
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const navItems = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/projects', label: 'My Projects', icon: FolderKanban },
  { to: '/containers', label: 'Container Setup', icon: Box },
  { to: '/objects', label: 'Object Manager', icon: Package },
  { to: '/workspace', label: '3D Workspace', icon: Cuboid },
  { to: '/algorithms', label: 'Algorithm Compare', icon: GitCompareArrows },
  { to: '/analytics', label: 'Analytics', icon: LineChart },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export function Sidebar({ mobileOpen, onCloseMobile }: SidebarProps) {
  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-xs lg:hidden"
          onClick={onCloseMobile}
        />
      )}

      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-charcoal-700/80 bg-charcoal-900 transition-transform duration-200 lg:static lg:translate-x-0',
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        )}
      >
        <div className="flex h-16 items-center justify-between border-b border-charcoal-700/80 px-5">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-cyan-500/40 bg-cyan-500/10 text-cyan-400">
              <Cuboid className="h-5 w-5" />
            </div>
            <div>
              <span className="block text-sm font-semibold tracking-wider text-slate-100">
                CUBIX
              </span>
              <span className="block text-[11px] font-medium tracking-wide text-slate-400">
                3D STORAGE ENGINE
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onCloseMobile}
            className="rounded-md p-1 text-slate-400 hover:bg-charcoal-800 hover:text-slate-200 lg:hidden"
            aria-label="Close navigation"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
          <p className="px-3 pb-2 text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
            Engineering Suite
          </p>
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={onCloseMobile}
                className={({ isActive }) =>
                  cn(
                    'group flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
                    isActive
                      ? 'border border-electric-500/30 bg-electric-600/15 text-cyan-300'
                      : 'border border-transparent text-slate-400 hover:bg-charcoal-800 hover:text-slate-100'
                  )
                }
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="border-t border-charcoal-700/80 p-4">
          <div className="rounded-lg border border-charcoal-700 bg-charcoal-950/70 p-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-300">Build Phase</span>
              <span className="rounded bg-electric-600/20 px-2 py-0.5 text-[11px] font-semibold text-electric-500">
                PHASE 1
              </span>
            </div>
            <p className="mt-1.5 text-xs text-slate-500">
              Foundation &amp; architecture initialized. Packing solvers queued for Phase 2.
            </p>
          </div>
        </div>
      </aside>
    </>
  );
}
