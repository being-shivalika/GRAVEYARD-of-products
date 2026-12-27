import { useEffect } from 'react';
import { IconX } from './Icons';

export default function Modal({ open, onClose, title, subtitle, size = 'lg', children }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => { if (e.key === 'Escape') onClose?.(); };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  if (!open) return null;

  const sizeClass = { sm: 'max-w-md', md: 'max-w-xl', lg: 'max-w-2xl', xl: 'max-w-4xl' }[size] || 'max-w-2xl';

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 bg-[#252525]/25 backdrop-blur-[2px] animate-fade-in"
      onMouseDown={(e) => { if (e.target === e.currentTarget) onClose?.(); }}
    >
      <div
        role="dialog"
        aria-modal="true"
        className={`w-full ${sizeClass} max-h-[92dvh] sm:max-h-[90vh] flex flex-col bg-[var(--bg-surface)] rounded-t-[24px] sm:rounded-[22px] shadow-[0_18px_50px_rgba(37,37,37,0.14)] overflow-hidden animate-slide-in-bottom sm:animate-fade-in`}
      >
        <div className="sm:hidden flex justify-center pt-2.5 pb-1 shrink-0">
          <div className="w-10 h-1 rounded-full bg-[var(--border-default)]" />
        </div>
        <div className="flex items-start justify-between gap-3 px-5 sm:px-6 py-3.5 sm:py-4 border-b border-[var(--border-light)] shrink-0">
          <div className="min-w-0">
            <h2 className="text-[18px] font-semibold text-[var(--ink-primary)] tracking-[-0.015em] truncate">{title}</h2>
            {subtitle && <p className="text-[13px] text-[var(--ink-secondary)] mt-0.5">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 -mr-1.5 flex items-center justify-center rounded-xl text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:bg-[var(--bg-subtle)] cursor-pointer shrink-0 transition-colors"
            aria-label="Close"
          >
            <IconX className="w-4 h-4" />
          </button>
        </div>
        <div className="overflow-y-auto px-5 sm:px-6 py-5 flex-1 safe-pb">{children}</div>
      </div>
    </div>
  );
}
