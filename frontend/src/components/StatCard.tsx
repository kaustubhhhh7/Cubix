import type { LucideIcon } from 'lucide-react';
import { cn } from '../utils/cn';

export type StatTone = 'sage' | 'blue' | 'peach' | 'yellow';

interface StatCardProps {
  label: string;
  value: string | number;
  hint: string;
  icon: LucideIcon;
  tone?: StatTone;
}

const cardToneStyles: Record<StatTone, string> = {
  sage: 'bg-[#CFE4D7]',
  blue: 'bg-[#CCE0F0]',
  peach: 'bg-[#F4D3C0]',
  yellow: 'bg-[#EFE5B6]',
};

const iconToneStyles: Record<StatTone, string> = {
  sage: 'bg-white/85 text-[#2F524A]',
  blue: 'bg-white/85 text-[#263B4D]',
  peach: 'bg-white/85 text-[#8F4C36]',
  yellow: 'bg-white/85 text-[#755A18]',
};

export function StatCard({ label, value, hint, icon: Icon, tone = 'sage' }: StatCardProps) {
  return (
    <div
      className={cn(
        'rounded-lg p-4 shadow-[0_1px_3px_rgba(38,54,64,0.06)]',
        cardToneStyles[tone]
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-[#263640]/85">{label}</p>
          <p className="mt-1.5 text-2xl font-semibold tracking-tight text-[#1E2E38]">{value}</p>
        </div>
        <div
          className={cn(
            'flex h-9 w-9 shrink-0 items-center justify-center rounded-md',
            iconToneStyles[tone]
          )}
        >
          <Icon className="h-4 w-4" />
        </div>
      </div>
      <p className="mt-2.5 text-xs text-[#263640]/70">{hint}</p>
    </div>
  );
}
