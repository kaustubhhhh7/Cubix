import type { ReactNode } from 'react';

interface PageHeaderProps {
  title: string;
  description?: string;
  action?: ReactNode;
}

export function PageHeader({ title, description, action }: PageHeaderProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E5E7E2] pb-4">
      <div>
        <h2 className="text-lg font-semibold tracking-tight text-[#263640]">{title}</h2>
        {description && <p className="mt-0.5 text-sm text-[#718087]">{description}</p>}
      </div>
      {action && <div className="flex items-center gap-2">{action}</div>}
    </div>
  );
}
