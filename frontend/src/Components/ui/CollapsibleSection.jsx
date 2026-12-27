import { useState } from 'react';
import { IconChevronDown } from './Icons';

export default function CollapsibleSection({ number, title, subtitle, defaultOpen = false, badge, children }) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <div className="ed-card overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="w-full flex items-center justify-between gap-3 px-5 py-3.5 text-left cursor-pointer hover:bg-[#fbfaf7] transition-colors"
      >
        <div className="flex items-center gap-3 min-w-0">
          {number && (
            <span className="px-2 py-0.5 rounded-lg bg-[var(--bg-subtle)] font-mono text-[11px] font-medium text-[var(--ink-secondary)] shrink-0">
              {number}
            </span>
          )}
          <div className="min-w-0">
            <div className="text-[15px] font-semibold text-[var(--ink-primary)] truncate">{title}</div>
            {subtitle && !open && <div className="text-[12px] text-[var(--ink-faint)] truncate">{subtitle}</div>}
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {badge}
          <IconChevronDown className={`w-4 h-4 text-[var(--ink-faint)] transition-transform ${open ? 'rotate-180' : ''}`} />
        </div>
      </button>
      {open && <div className="px-5 pb-5 pt-3 border-t border-[var(--border-light)] animate-fade-in">{children}</div>}
    </div>
  );
}
