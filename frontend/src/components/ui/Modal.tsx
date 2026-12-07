import { useEffect, type ReactNode } from 'react';
import { X } from 'lucide-react';

interface ModalProps {
  open: boolean;
  title: string;
  description?: string;
  onClose: () => void;
  children: ReactNode;
}

export function Modal({ open, title, description, onClose, children }: ModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#263640]/30 p-4">
      <div
        className="w-full max-w-md rounded-lg border border-[#E5E7E2] bg-white shadow-sm"
        role="dialog"
        aria-modal="true"
      >
        <div className="flex items-start justify-between border-b border-[#E5E7E2] bg-[#F8F7F2] px-5 py-4">
          <div>
            <h3 className="text-base font-semibold text-[#263640]">{title}</h3>
            {description && <p className="mt-0.5 text-xs text-[#718087]">{description}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded p-1 text-[#718087] hover:bg-[#F0F2EF] hover:text-[#263640]"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}
