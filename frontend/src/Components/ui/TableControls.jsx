import { useState, useRef, useEffect } from 'react';
import { IconColumns, IconCheck } from './Icons';
import { getToneClass } from '../../utils/pastelTokens';

export function ViewSwitcher({ views, active, onChange, tone = 'lavender' }) {
  const toneClass = getToneClass(tone);
  return (
    <div className={`${toneClass} inline-flex items-center p-0.5 rounded-[9px] bg-[var(--bg-surface-alt)] border border-[var(--border-default)]`}>
      {views.map((v) => {
        const Icon = v.icon;
        const isActive = active === v.id;
        return (
          <button
            key={v.id}
            type="button"
            onClick={() => onChange(v.id)}
            className={`inline-flex items-center gap-1.5 h-7 px-2.5 rounded-[7px] text-[12.5px] transition-all duration-200 cursor-pointer ${
              isActive
                ? 'bg-[var(--tone-bg)] text-[#252525] font-semibold border border-[var(--tone-border)] shadow-[0_1px_3px_rgba(37,37,37,0.06)]'
                : 'text-[var(--ink-secondary)] border border-transparent hover:text-[var(--ink-primary)] hover:bg-[var(--tone-soft)]'
            }`}
          >
            {Icon && <Icon className="w-3.5 h-3.5" />}
            <span>{v.label}</span>
          </button>
        );
      })}
    </div>
  );
}

export function ColumnToggle({ columns, visible, onToggle, tone = 'lavender' }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const toneClass = getToneClass(tone);

  useEffect(() => {
    if (!open) return;
    const onClick = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    window.addEventListener('mousedown', onClick);
    return () => window.removeEventListener('mousedown', onClick);
  }, [open]);

  return (
    <div className={`relative ${toneClass}`} ref={ref}>
      <button type="button" onClick={() => setOpen((o) => !o)} className="nb-btn-secondary">
        <IconColumns className="w-3.5 h-3.5" />
        <span className="hidden sm:inline">Columns</span>
      </button>
      {open && (
        <div className="absolute right-0 mt-1.5 w-48 rounded-[10px] bg-[var(--bg-surface)] shadow-[var(--shadow-popover)] border border-[var(--border-default)] p-1 z-40 animate-fade-in">
          <div className="px-2.5 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-faint)]">Show columns</div>
          {columns.map((col) => {
            const checked = visible[col.id] !== false;
            return (
              <button
                key={col.id}
                type="button"
                disabled={col.locked}
                onClick={() => onToggle(col.id)}
                className="w-full px-2.5 py-1.5 rounded-[7px] flex items-center justify-between text-[13px] text-[var(--ink-primary)] hover:bg-[var(--tone-soft)] disabled:opacity-40 cursor-pointer transition-colors"
              >
                <span>{col.label}</span>
                {checked && (
                  <span className="w-4 h-4 rounded-[4px] bg-[var(--tone-bg)] border border-[var(--tone-border)] inline-flex items-center justify-center text-[#252525]">
                    <IconCheck className="w-3 h-3" />
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
