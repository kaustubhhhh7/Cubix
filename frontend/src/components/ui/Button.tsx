import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { cn } from '../../utils/cn';

export type ButtonVariant =
  | 'primary'
  | 'secondary'
  | 'forest'
  | 'pdf'
  | 'excel'
  | 'sage'
  | 'blue'
  | 'peach'
  | 'yellow'
  | 'lavender'
  | 'ghost'
  | 'danger';
export type ButtonSize = 'sm' | 'md';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  children: ReactNode;
}

const variantStyles: Record<ButtonVariant, string> = {
  primary:
    'bg-[#334B5E] text-white border border-[#334B5E] hover:bg-[#263640] focus-visible:ring-2 focus-visible:ring-[#334B5E]/25',
  secondary:
    'bg-white text-[#263640] border border-[#E5E7E2] hover:bg-[#F0F2EF] focus-visible:ring-2 focus-visible:ring-[#334B5E]/15',
  forest:
    'bg-[#426B62] text-white border border-[#426B62] shadow-xs hover:bg-[#34574F] focus-visible:ring-2 focus-visible:ring-[#426B62]/30',
  pdf:
    'bg-[#E04F44] text-white border border-[#E04F44] shadow-xs hover:bg-[#C93E34] focus-visible:ring-2 focus-visible:ring-[#E04F44]/30',
  excel:
    'bg-[#16A34A] text-white border border-[#16A34A] shadow-xs hover:bg-[#15803D] focus-visible:ring-2 focus-visible:ring-[#16A34A]/30',
  sage:
    'bg-[#DDEBE2] text-[#2F524A] border border-[#426B62]/25 hover:bg-[#CEE2D5] focus-visible:ring-2 focus-visible:ring-[#426B62]/20',
  blue:
    'bg-[#DCE8F2] text-[#263B4D] border border-[#334B5E]/25 hover:bg-[#CDDFEE] focus-visible:ring-2 focus-visible:ring-[#334B5E]/20',
  peach:
    'bg-[#F5E1D5] text-[#7D412D] border border-[#C77D62]/30 hover:bg-[#EED4C4] focus-visible:ring-2 focus-visible:ring-[#C77D62]/20',
  yellow:
    'bg-[#F3EDCF] text-[#5C4D1E] border border-[#D99B65]/35 hover:bg-[#EAE1B9] focus-visible:ring-2 focus-visible:ring-[#D99B65]/20',
  lavender:
    'bg-[#E9DFED] text-[#453450] border border-[#4D3B59]/25 hover:bg-[#DFD0E6] focus-visible:ring-2 focus-visible:ring-[#4D3B59]/20',
  ghost:
    'bg-transparent text-[#718087] border border-transparent hover:bg-[#F0F2EF] hover:text-[#263640]',
  danger:
    'bg-white text-[#C77D62] border border-[#E5E7E2] hover:border-[#C77D62]/50 hover:bg-[#F5E1D5]/40',
};

const sizeStyles: Record<ButtonSize, string> = {
  sm: 'h-8 px-3 text-xs',
  md: 'h-9 px-4 text-sm',
};

export function Button({
  variant = 'primary',
  size = 'md',
  className,
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      className={cn(
        'inline-flex cursor-pointer items-center justify-center gap-2 rounded-md font-medium transition-all active:scale-[0.98] focus:outline-none disabled:cursor-not-allowed disabled:opacity-50 disabled:active:scale-100',
        variantStyles[variant],
        sizeStyles[size],
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
}
