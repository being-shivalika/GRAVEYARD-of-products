import { useArchive } from '../../data/archiveStore';
import { IconCheck, IconTrash } from './Icons';

export default function ConfirmModal() {
  const { confirmState } = useArchive();
  if (!confirmState) return null;

  const isDanger = confirmState.tone === 'danger';

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-[#252525]/28 backdrop-blur-[1px] animate-fade-in"
      onMouseDown={(e) => { if (e.target === e.currentTarget) confirmState.resolve(false); }}
    >
      <div className={`${isDanger ? 'tone-neutral' : 'tone-amber'} w-full max-w-sm bg-[var(--bg-surface)] rounded-[14px] border border-[var(--border-default)] shadow-[var(--shadow-popover)] p-6 space-y-5`}>
        <div className="flex items-start gap-3">
          <span className="nb-icon-chip w-9 h-9 rounded-[9px] mt-0.5">
            {isDanger ? <IconTrash className="w-4 h-4" /> : <IconCheck className="w-4 h-4" />}
          </span>
          <div className="space-y-1 min-w-0">
            <h3 className="text-[16px] font-semibold text-[var(--ink-primary)] tracking-[-0.015em]">
              {confirmState.title}
            </h3>
            {confirmState.message && (
              <p className="text-[13.5px] text-[var(--ink-muted)] leading-relaxed">
                {confirmState.message}
              </p>
            )}
          </div>
        </div>
        <div className="flex items-center justify-end gap-2.5 pt-1">
          <button type="button" onClick={() => confirmState.resolve(false)} className="nb-btn-secondary">
            Cancel
          </button>
          <button
            type="button"
            onClick={() => confirmState.resolve(true)}
            className={isDanger ? 'nb-btn-danger' : 'nb-btn-primary'}
          >
            {isDanger ? <IconTrash className="w-3.5 h-3.5" /> : <IconCheck className="w-3.5 h-3.5" />}
            {confirmState.confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
