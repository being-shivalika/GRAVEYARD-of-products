import { useState } from 'react';
import { IconChevronDown } from './Icons';

export default function CollapsibleSection({ number, title, subtitle, defaultOpen = false, badge, children }) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <div className="border border-[#e8e8e3] rounded-lg bg-white overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="w-full flex items-center justify-between gap-3 px-4 py-2.5 text-left cursor-pointer hover:bg-[#fafaf8] transition-colors"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          {number && <span className="font-mono text-[11px] text-[#999990] shrink-0">{number}</span>}
          <div className="min-w-0">
            <div className="text-[13px] font-medium text-[#1c1c1a] truncate">{title}</div>
            {subtitle && !open && <div className="text-[11px] text-[#84847c] truncate">{subtitle}</div>}
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {badge}
          <IconChevronDown className={`w-3.5 h-3.5 text-[#8c8c84] transition-transform ${open ? 'rotate-180' : ''}`} />
        </div>
      </button>
      {open && <div className="px-4 pb-4 border-t border-[#f0f0ec] animate-fade-in">{children}</div>}
    </div>
  );
}
