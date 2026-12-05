import type { LucideIcon } from 'lucide-react';
import { cn } from '../utils/cn';

interface StatCardProps {
  label: string;
  value: string | number;
  hint: string;
  icon: LucideIcon;
  accent?: 'blue' | 'cyan';
}

export function StatCard({ label, value, hint, icon: Icon, accent = 'cyan' }: StatCardProps) {
  return (
    <div className="rounded-xl border border-charcoal-700/80 bg-charcoal-900 p-5 transition-colors hover:border-charcoal-700 hover:bg-charcoal-850/90">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-xs font-medium tracking-wide text-slate-400 uppercase">{label}</p>
          <p className="mt-2 text-2xl font-semibold tracking-tight text-slate-100">{value}</p>
        </div>
        <div
          className={cn(
            'flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border',
            accent === 'cyan'
              ? 'border-cyan-500/30 bg-cyan-500/10 text-cyan-400'
              : 'border-electric-500/30 bg-electric-500/10 text-electric-500'
          )}
        >
          <Icon className="h-5 w-5" />
        </div>
      </div>
      <p className="mt-3 text-xs text-slate-500">{hint}</p>
    </div>
  );
}
