import { useEffect, type ReactNode } from 'react';
import { X } from 'lucide-react';

interface ModalShellProps {
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: ReactNode;
  maxWidthClass?: string;
}

export function ModalShell({
  title,
  subtitle,
  onClose,
  children,
  maxWidthClass = 'max-w-2xl',
}: ModalShellProps) {
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <button
        type="button"
        aria-label="Close dialog"
        onClick={onClose}
        className="absolute inset-0 bg-black/60 backdrop-blur-md cursor-default"
      />
      <div
        className={`relative w-full ${maxWidthClass} max-h-[85vh] flex flex-col rounded-3xl liquid-glass bg-black/75 text-white shadow-2xl`}
        style={{ background: 'rgba(10, 10, 12, 0.78)', backdropFilter: 'blur(24px)' }}
      >
        <div className="flex items-start justify-between gap-4 px-6 sm:px-8 pt-6 pb-4 border-b border-white/10">
          <div className="min-w-0">
            <h2 className="text-xl sm:text-2xl font-normal tracking-[-0.02em] text-white truncate">
              {title}
            </h2>
            {subtitle ? <p className="mt-1 text-sm text-gray-400">{subtitle}</p> : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-full liquid-glass flex items-center justify-center text-white hover:text-gray-200 transition-colors shrink-0 cursor-pointer"
            aria-label="Close"
          >
            <X size={16} />
          </button>
        </div>
        <div className="overflow-y-auto px-6 sm:px-8 py-6">{children}</div>
      </div>
    </div>
  );
}
