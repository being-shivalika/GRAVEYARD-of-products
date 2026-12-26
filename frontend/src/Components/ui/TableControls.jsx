import { useState, useRef, useEffect } from 'react';
import { IconColumns, IconCheck } from './Icons';

export function ViewSwitcher({ views, active, onChange }) {
  return (
    <div className="inline-flex items-center p-0.5 rounded-md border border-[#e3e3de] bg-[#f4f4f1]">
      {views.map((v) => {
        const Icon = v.icon;
        const isActive = active === v.id;
        return (
          <button
            key={v.id}
            type="button"
            onClick={() => onChange(v.id)}
            className={`inline-flex items-center gap-1.5 h-7 px-2.5 rounded text-[11px] font-medium transition-colors cursor-pointer ${
              isActive
                ? 'bg-white text-[#1c1c1a] shadow-[0_1px_2px_rgba(0,0,0,0.06)]'
                : 'text-[#6c6c65] hover:text-[#1c1c1a]'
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
        <div className="absolute right-0 mt-1.5 w-44 rounded-md border border-[#e3e3de] bg-white shadow-lg py-1.5 z-40 animate-fade-in">
          <div className="px-3 py-1 text-[10px] font-medium uppercase tracking-wider text-[#8c8c84]">Show columns</div>
          {columns.map((col) => {
            const checked = visible[col.id] !== false;
            return (
              <button
                key={col.id}
                type="button"
                disabled={col.locked}
                onClick={() => onToggle(col.id)}
                className="w-full px-3 py-1.5 flex items-center justify-between text-xs text-[#2c2c28] hover:bg-[#f5f5f2] disabled:opacity-40 cursor-pointer"
              >
                <span>{col.label}</span>
                {checked && <IconCheck className="w-3.5 h-3.5 text-[#1c1c1a]" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
