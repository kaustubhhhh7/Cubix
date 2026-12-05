import { Construction } from 'lucide-react';

interface PlaceholderBannerProps {
  title: string;
  description: string;
  phase?: string;
}

export function PlaceholderBanner({
  title,
  description,
  phase = 'Phase 2',
}: PlaceholderBannerProps) {
  return (
    <div className="flex items-start gap-3 rounded-xl border border-cyan-500/25 bg-cyan-500/5 p-4">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-cyan-500/30 bg-cyan-500/10 text-cyan-400">
        <Construction className="h-4 w-4" />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="text-sm font-semibold text-slate-100">{title}</h3>
          <span className="rounded border border-cyan-500/30 bg-cyan-500/10 px-2 py-0.5 text-[10px] font-semibold tracking-wider text-cyan-300 uppercase">
            {phase} Planned
          </span>
        </div>
        <p className="mt-1 text-xs leading-relaxed text-slate-400">{description}</p>
      </div>
    </div>
  );
}
