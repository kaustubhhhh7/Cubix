import { NavLink } from 'react-router-dom';
import {
  Cuboid,
  FolderKanban,
  GitCompareArrows,
  LayoutDashboard,
  X,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { cn } from '../utils/cn';
import cubixLogo from './ui/Cubix Intelligent Storage Logo.png';

interface SidebarProps {
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const navItems = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/projects', label: 'Projects', icon: FolderKanban, end: false },
  { to: '/workspace', label: 'Packing Workspace', icon: Cuboid, end: false },
  { to: '/results', label: 'Results & Comparison', icon: GitCompareArrows, end: false },
];

export function Sidebar({ mobileOpen, onCloseMobile }: SidebarProps) {
  const { user } = useAuth();
  const displayName =
    (user?.user_metadata?.full_name as string | undefined) ||
    user?.email?.split('@')[0] ||
    'Logistics Officer';
  const initials = displayName.slice(0, 2).toUpperCase();

  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-[#263640]/25 lg:hidden"
          onClick={onCloseMobile}
        />
      )}

      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-50 flex w-60 flex-col border-r border-[#E5E7E2] bg-white transition-transform duration-200 lg:static lg:translate-x-0',
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        )}
      >
        <div className="flex h-20 items-center justify-between border-b border-[#E5E7E2] bg-[#F8F7F2] px-3">
          <img
            src={cubixLogo}
            alt="Cubix"
            className="h-14 w-full max-w-[205px] object-contain"
          />

          <button
            type="button"
            onClick={onCloseMobile}
            className="rounded p-1 text-[#718087] hover:bg-[#F0F2EF] hover:text-[#263640] lg:hidden"
            aria-label="Close navigation"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
          <p className="px-3 pb-2 text-[11px] font-semibold tracking-wider text-[#929C9F] uppercase">
            Navigation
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
                    'flex items-center gap-2.5 rounded-md border-l-3 px-3 py-2 text-sm font-medium transition-colors',
                    isActive
                      ? 'border-l-[#426B62] bg-[#DDEBE2] text-[#263640]'
                      : 'border-l-transparent text-[#718087] hover:bg-[#F0F2EF] hover:text-[#263640]'
                  )
                }
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="border-t border-[#E5E7E2] bg-[#F8F7F2] p-3">
          <div className="flex items-center gap-2.5 rounded-md border border-[#E5E7E2] bg-white px-3 py-2">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#DCE8F2] text-xs font-semibold text-[#334B5E]">
              {initials}
            </div>
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-[#263640]">{displayName}</p>
              <p className="truncate text-[11px] text-[#718087]">{user?.email ?? ''}</p>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}
