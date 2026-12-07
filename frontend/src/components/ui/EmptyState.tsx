import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: ReactNode;
}

export function EmptyState({ icon: Icon, title, description, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-md border border-dashed border-[#E5E7E2] bg-[#F8F7F2] px-6 py-10 text-center">
      <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-md border border-[#E5E7E2] bg-white text-[#718087]">
        <Icon className="h-5 w-5" />
      </div>
      <p className="text-sm font-medium text-[#263640]">{title}</p>
      <p className="mt-1 max-w-md text-xs leading-relaxed text-[#718087]">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
