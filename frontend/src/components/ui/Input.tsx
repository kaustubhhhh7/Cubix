import type { InputHTMLAttributes } from 'react';
import { cn } from '../../utils/cn';

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
}

export function Input({ label, error, className, id, ...props }: InputProps) {
  return (
    <div className="w-full">
      {label && (
        <label htmlFor={id} className="mb-1 block text-xs font-medium text-[#718087]">
          {label}
        </label>
      )}
      <input
        id={id}
        className={cn(
          'h-9 w-full rounded-md border border-[#E5E7E2] bg-white px-3 text-sm text-[#263640] placeholder:text-[#929C9F] focus:border-[#426B62] focus:ring-2 focus:ring-[#DDEBE2] focus:outline-none disabled:bg-[#F0F2EF] disabled:text-[#718087]',
          error && 'border-[#C77D62] focus:border-[#C77D62] focus:ring-[#F5E1D5]',
          className
        )}
        {...props}
      />
      {error && <p className="mt-1 text-xs text-[#C77D62]">{error}</p>}
    </div>
  );
}
