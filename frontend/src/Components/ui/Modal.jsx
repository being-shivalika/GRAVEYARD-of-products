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
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/25 backdrop-blur-[1px] animate-fade-in"
      onMouseDown={(e) => { if (e.target === e.currentTarget) onClose?.(); }}
    >
      <div
        role="dialog"
        aria-modal="true"
        className={`w-full ${sizeClass} max-h-[90vh] flex flex-col bg-white border border-[#e3e3de] rounded-lg shadow-[0_12px_40px_rgba(0,0,0,0.12)] overflow-hidden`}
      >
        <div className="flex items-start justify-between gap-4 px-5 py-3.5 border-b border-[#ecece7] shrink-0">
          <div>
            <h2 className="text-[15px] font-semibold text-[#1c1c1a] tracking-tight">{title}</h2>
            {subtitle && <p className="text-xs text-[#73736b] mt-0.5">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded text-[#787870] hover:text-[#1c1c1a] hover:bg-[#f4f4f1] cursor-pointer"
            aria-label="Close"
          >
            <IconX className="w-4 h-4" />
          </button>
        </div>
        <div className="overflow-y-auto px-5 py-4 flex-1">{children}</div>
      </div>
    </div>
  );
}
