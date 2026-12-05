import { Link } from 'react-router-dom';
import { LogIn, LogOut, Menu, Plus, Server } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { cn } from '../utils/cn';

interface NavbarProps {
  title: string;
  subtitle?: string;
  apiConnected: boolean | null;
  onOpenMobileNav: () => void;
}

export function Navbar({ title, subtitle, apiConnected, onOpenMobileNav }: NavbarProps) {
  const { user, signOut } = useAuth();

  return (
    <header className="flex h-16 shrink-0 items-center justify-between border-b border-charcoal-700/80 bg-charcoal-900/90 px-4 backdrop-blur-sm sm:px-6">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobileNav}
          className="rounded-lg border border-charcoal-700 bg-charcoal-850 p-2 text-slate-300 hover:border-charcoal-700 hover:bg-charcoal-800 lg:hidden"
          aria-label="Open navigation"
        >
          <Menu className="h-4 w-4" />
        </button>

        <div>
          <h1 className="text-base font-semibold tracking-tight text-slate-100 sm:text-lg">
            {title}
          </h1>
          {subtitle && <p className="hidden text-xs text-slate-400 sm:block">{subtitle}</p>}
        </div>
      </div>

      <div className="flex items-center gap-3">
        <div
          className={cn(
            'hidden items-center gap-2 rounded-md border px-2.5 py-1 text-xs font-medium sm:flex',
            apiConnected === true
              ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
              : apiConnected === false
                ? 'border-amber-500/30 bg-amber-500/10 text-amber-300'
                : 'border-charcoal-700 bg-charcoal-850 text-slate-400'
          )}
        >
          <Server className="h-3.5 w-3.5" />
          <span>
            {apiConnected === true
              ? 'API Online'
              : apiConnected === false
                ? 'API Offline'
                : 'Checking API'}
          </span>
        </div>

        <Link
          to="/projects"
          className="inline-flex items-center gap-1.5 rounded-lg bg-electric-600 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-electric-500"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>New Project</span>
        </Link>

        {user ? (
          <button
            type="button"
            onClick={() => void signOut()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-charcoal-700 bg-charcoal-850 px-3 py-1.5 text-xs font-medium text-slate-300 transition-colors hover:bg-charcoal-800 hover:text-white"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Sign Out</span>
          </button>
        ) : (
          <Link
            to="/login"
            className="inline-flex items-center gap-1.5 rounded-lg border border-charcoal-700 bg-charcoal-850 px-3 py-1.5 text-xs font-medium text-slate-300 transition-colors hover:border-cyan-500/40 hover:text-cyan-300"
          >
            <LogIn className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Sign In</span>
          </Link>
        )}
      </div>
    </header>
  );
}
