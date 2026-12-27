import { useState, useRef, useEffect } from 'react';
import { IconColumns, IconCheck } from './Icons';

export function ViewSwitcher({ views, active, onChange }) {
  return (
    <div className="inline-flex items-center p-1 rounded-xl bg-[var(--bg-subtle)]">
      {views.map((v) => {
        const Icon = v.icon;
        const isActive = active === v.id;
        return (
          <button
            key={v.id}
            type="button"
            onClick={() => onChange(v.id)}
            className={`inline-flex items-center gap-1.5 h-8 sm:h-7 px-3 sm:px-2.5 rounded-lg text-[12px] font-medium transition-colors cursor-pointer ${
              isActive
                ? 'bg-[var(--bg-surface)] text-[var(--ink-primary)] shadow-[0_1px_2px_rgba(37,37,37,0.06)]'
                : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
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

export function ColumnToggle({ columns, visible, onToggle }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return;
    const onClick = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    window.addEventListener('mousedown', onClick);
    return () => window.removeEventListener('mousedown', onClick);
  }, [open]);

  return (
    <div className="relative" ref={ref}>
      <button type="button" onClick={() => setOpen((o) => !o)} className="nb-btn-secondary">
        <IconColumns className="w-3.5 h-3.5" />
        <span className="hidden sm:inline">Columns</span>
      </button>
      {open && (
        <div className="absolute right-0 mt-2 w-48 rounded-2xl bg-[var(--bg-surface)] shadow-[0_12px_36px_rgba(37,37,37,0.12)] border border-[var(--border-light)] p-1.5 z-40 animate-fade-in">
          <div className="px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-faint)]">Show columns</div>
          {columns.map((col) => {
            const checked = visible[col.id] !== false;
            return (
              <button
                key={col.id}
                type="button"
                disabled={col.locked}
                onClick={() => onToggle(col.id)}
                className="w-full px-3 py-2 rounded-xl flex items-center justify-between text-[13px] text-[var(--ink-primary)] hover:bg-[var(--bg-subtle)] disabled:opacity-40 cursor-pointer"
              >
                <span>{col.label}</span>
                {checked && <IconCheck className="w-3.5 h-3.5 text-[var(--ink-primary)]" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
