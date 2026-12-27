import { useState } from 'react';
import { IconChevronDown } from './Icons';
import { getToneClass } from '../../utils/pastelTokens';

export default function CollapsibleSection({
  number,
  title,
  subtitle,
  defaultOpen = false,
  badge,
  tone = 'lavender',
  children,
}) {
  const [open, setOpen] = useState(defaultOpen);
  const toneClass = getToneClass(tone);

  return (
    <div className={`ed-card ${toneClass} overflow-hidden`}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="w-full flex items-center justify-between gap-3 px-4 py-3 text-left cursor-pointer hover:bg-[var(--tone-soft)] transition-colors duration-200"
      >
        <div className="flex items-center gap-3 min-w-0">
          {number && (
            <span className="px-2 py-0.5 rounded-[6px] bg-[var(--tone-bg)] border border-[var(--tone-border)] font-mono text-[11px] font-semibold text-[#252525] shrink-0">
              {number}
            </span>
          )}
          <div className="min-w-0">
            <div className="text-[14.5px] font-semibold text-[var(--ink-primary)] truncate">{title}</div>
            {subtitle && !open && <div className="text-[12px] text-[var(--ink-muted)] truncate">{subtitle}</div>}
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {badge}
          <IconChevronDown className={`w-4 h-4 text-[var(--ink-secondary)] transition-transform duration-200 ${open ? 'rotate-180' : ''}`} />
        </div>
      </button>
      {open && <div className="px-4 pb-4 pt-3 border-t border-[var(--border-light)] animate-fade-in">{children}</div>}
    </div>
  );
}
