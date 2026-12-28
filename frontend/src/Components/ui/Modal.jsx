import { useEffect } from 'react';
import { IconX } from './Icons';
import { getToneClass } from '../../utils/pastelTokens';

export default function Modal({
  open,
  onClose,
  onRequestClose,
  title,
  subtitle,
  icon: Icon,
  tone = 'lavender',
  size = 'lg',
  children,
}) {
  const handleClose = onRequestClose || onClose;
  const toneClass = getToneClass(tone);

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => { if (e.key === 'Escape') handleClose?.(); };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKey);
    };
  }, [open, handleClose]);

  if (!open) return null;

  const sizeClass = { sm: 'max-w-md', md: 'max-w-xl', lg: 'max-w-2xl', xl: 'max-w-4xl' }[size] || 'max-w-2xl';

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 bg-[#252525]/28 backdrop-blur-[1px] animate-fade-in"
      onMouseDown={(e) => { if (e.target === e.currentTarget) handleClose?.(); }}
    >
      <div
        role="dialog"
        aria-modal="true"
        className={`${toneClass} w-full ${sizeClass} max-h-[92dvh] sm:max-h-[88vh] flex flex-col bg-[var(--bg-surface)] rounded-t-[14px] sm:rounded-[14px] border border-[var(--border-default)] shadow-[var(--shadow-popover)] overflow-hidden animate-slide-in-bottom sm:animate-fade-in`}
      >
        <div className="sm:hidden flex justify-center pt-2 pb-0.5 shrink-0 bg-[var(--bg-sidebar)]">
          <div className="w-9 h-1 rounded-full bg-[var(--border-strong)]" />
        </div>
        <div className="flex items-start justify-between gap-3 px-6 py-4.5 border-b border-[var(--border-default)] bg-[var(--bg-sidebar)] shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            {Icon && (
              <span className="nb-icon-chip w-8 h-8 rounded-[8px]">
                <Icon className="w-4 h-4" />
              </span>
            )}
            <div className="min-w-0">
              <h2 className="text-[16px] font-semibold text-[var(--ink-primary)] tracking-[-0.015em] truncate">{title}</h2>
              {subtitle && <p className="text-[12.5px] text-[var(--ink-muted)] mt-0.5">{subtitle}</p>}
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="w-8 h-8 -mr-1 flex items-center justify-center rounded-[8px] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:bg-[var(--tone-soft)] cursor-pointer shrink-0 transition-colors"
            aria-label="Close"
          >
            <IconX className="w-4 h-4" />
          </button>
        </div>
        <div className="overflow-y-auto px-6 py-5 sm:py-6 flex-1 safe-pb">{children}</div>
      </div>
    </div>
  );
}
