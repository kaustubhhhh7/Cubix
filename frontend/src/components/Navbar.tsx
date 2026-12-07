import { ChevronRight, LogOut, Menu, Server } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { cn } from '../utils/cn';

interface NavbarProps {
  title: string;
  breadcrumb: string;
  apiConnected: boolean | null;
  onOpenMobileNav: () => void;
}

export function Navbar({ title, breadcrumb, apiConnected, onOpenMobileNav }: NavbarProps) {
  const { user, signOut } = useAuth();

  return (
    <header className="flex h-16 shrink-0 items-center justify-between border-b border-[#E5E7E2] bg-white px-4 sm:px-6">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobileNav}
          className="rounded-md border border-[#E5E7E2] bg-white p-2 text-[#263640] hover:bg-[#F0F2EF] lg:hidden"
          aria-label="Open navigation"
        >
          <Menu className="h-4 w-4" />
        </button>

        <div>
          <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#718087]">
            <span>Cubix</span>
            <ChevronRight className="h-3 w-3" />
            <span className="text-[#426B62]">{breadcrumb}</span>
          </div>
          <h1 className="text-base font-semibold tracking-tight text-[#263640]">{title}</h1>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <div
          className={cn(
            'hidden items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium sm:flex',
            apiConnected === true
              ? 'border-[#426B62]/25 bg-[#DDEBE2] text-[#426B62]'
              : apiConnected === false
                ? 'border-[#C77D62]/30 bg-[#F5E1D5] text-[#8F4C36]'
                : 'border-[#E5E7E2] bg-[#F0F2EF] text-[#718087]'
          )}
        >
          <Server className="h-3.5 w-3.5" />
          <span>
            {apiConnected === true
              ? 'Engine Connected'
              : apiConnected === false
                ? 'Engine Offline'
                : 'Checking Engine'}
          </span>
        </div>

        {user && (
          <span className="hidden text-xs font-medium text-[#718087] md:inline">
            {user.email}
          </span>
        )}

        <button
          type="button"
          onClick={() => void signOut()}
          className="inline-flex h-8 items-center gap-1.5 rounded-md border border-[#E5E7E2] bg-white px-3 text-xs font-medium text-[#263640] transition-colors hover:bg-[#F0F2EF]"
        >
          <LogOut className="h-3.5 w-3.5 text-[#718087]" />
          <span className="hidden sm:inline">Sign Out</span>
        </button>
      </div>
    </header>
  );
}
