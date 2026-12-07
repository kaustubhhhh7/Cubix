import type { ReactNode } from 'react';
import { cn } from '../utils/cn';

interface SectionCardProps {
  title: string;
  description?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  tone?: 'white' | 'mint' | 'ivory';
}

const surfaceTones = {
  white: 'bg-white border-[#E5E7E2]',
  mint: 'bg-[#E0EEE9]/60 border-[#426B62]/20',
  ivory: 'bg-[#F8F7F2] border-[#E5E7E2]',
};

export function SectionCard({
  title,
  description,
  action,
  children,
  className,
  tone = 'white',
}: SectionCardProps) {
  return (
    <section
      className={cn(
        'rounded-lg border p-5 shadow-[0_1px_2px_rgba(38,54,64,0.04)]',
        surfaceTones[tone],
        className
      )}
    >
      <div className="mb-4 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-sm font-semibold text-[#263640]">{title}</h3>
          {description && <p className="mt-0.5 text-xs text-[#718087]">{description}</p>}
        </div>
        {action && <div className="shrink-0">{action}</div>}
      </div>
      {children}
    </section>
  );
}
