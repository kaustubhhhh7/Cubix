import type { SelectHTMLAttributes } from 'react';
import { cn } from '../../utils/cn';

interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
}

export function Select({ label, className, id, children, ...props }: SelectProps) {
  return (
    <div className="w-full">
      {label && (
        <label htmlFor={id} className="mb-1 block text-xs font-medium text-[#718087]">
          {label}
        </label>
      )}
      <select
        id={id}
        className={cn(
          'h-9 w-full rounded-md border border-[#E5E7E2] bg-white px-3 text-sm text-[#263640] focus:border-[#426B62] focus:ring-2 focus:ring-[#DDEBE2] focus:outline-none disabled:bg-[#F0F2EF]',
          className
        )}
        {...props}
      >
        {children}
      </select>
    </div>
  );
}
