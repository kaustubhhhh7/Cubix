import { cn } from '../../utils/cn';

type BadgeTone = 'sage' | 'blue' | 'peach' | 'yellow' | 'lavender' | 'neutral';

interface StatusBadgeProps {
  label: string;
  tone?: BadgeTone;
  className?: string;
}

const toneStyles: Record<BadgeTone, string> = {
  sage: 'bg-[#DDEBE2] text-[#426B62] border-[#426B62]/20',
  blue: 'bg-[#DCE8F2] text-[#334B5E] border-[#334B5E]/20',
  peach: 'bg-[#F5E1D5] text-[#8F4C36] border-[#C77D62]/25',
  yellow: 'bg-[#F3EDCF] text-[#6B5A24] border-[#D99B65]/25',
  lavender: 'bg-[#E9DFED] text-[#4D3B59] border-[#4D3B59]/20',
  neutral: 'bg-[#F0F2EF] text-[#718087] border-[#E5E7E2]',
};

export function statusToTone(status: string): BadgeTone {
  switch (status.toLowerCase()) {
    case 'completed':
    case 'ready':
      return 'sage';
    case 'running':
      return 'blue';
    case 'draft':
    case 'pending':
      return 'yellow';
    case 'failed':
      return 'peach';
    default:
      return 'neutral';
  }
}

export function StatusBadge({ label, tone = 'neutral', className }: StatusBadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded border px-2 py-0.5 text-[11px] font-medium capitalize',
        toneStyles[tone],
        className
      )}
    >
      {label}
    </span>
  );
}
