import { useArchive } from '../../data/archiveStore';

export default function ConfirmModal() {
  const { confirmState } = useArchive();
  if (!confirmState) return null;

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-[#252525]/25 backdrop-blur-[2px] animate-fade-in"
      onMouseDown={(e) => { if (e.target === e.currentTarget) confirmState.resolve(false); }}
    >
      <div className="w-full max-w-sm bg-[var(--bg-surface)] rounded-[22px] shadow-[0_18px_48px_rgba(37,37,37,0.16)] p-6 space-y-5">
        <div className="space-y-1.5">
          <h3 className="text-[17px] font-semibold text-[var(--ink-primary)] tracking-[-0.015em]">
            {confirmState.title}
          </h3>
          <p className="text-[14px] text-[var(--ink-secondary)] leading-relaxed">
            {confirmState.message}
          </p>
        </div>
        <div className="flex items-center justify-end gap-2">
          <button type="button" onClick={() => confirmState.resolve(false)} className="nb-btn-secondary">
            Cancel
          </button>
          <button
            type="button"
            onClick={() => confirmState.resolve(true)}
            className={
              confirmState.tone === 'danger'
                ? 'nb-btn-primary bg-[#6b3b45] hover:bg-[#572f37]'
                : 'nb-btn-primary'
            }
          >
            {confirmState.confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
