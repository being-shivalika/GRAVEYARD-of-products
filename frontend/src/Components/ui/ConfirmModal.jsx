import { useArchive } from '../../data/archiveStore';

export default function ConfirmModal() {
  const { confirmState } = useArchive();
  if (!confirmState) return null;

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/25 backdrop-blur-[1px] animate-fade-in"
      onMouseDown={(e) => { if (e.target === e.currentTarget) confirmState.resolve(false); }}
    >
      <div className="w-full max-w-sm bg-white border border-[#e3e3de] rounded-lg shadow-xl p-5 space-y-4">
        <div>
          <h3 className="text-sm font-semibold text-[#1c1c1a] mb-1">{confirmState.title}</h3>
          <p className="text-xs text-[#66665f] leading-relaxed">{confirmState.message}</p>
        </div>
        <div className="flex items-center justify-end gap-2">
          <button type="button" onClick={() => confirmState.resolve(false)} className="nb-btn-secondary">Cancel</button>
          <button
            type="button"
            onClick={() => confirmState.resolve(true)}
            className={confirmState.tone === 'danger' ? 'nb-btn-danger bg-[#9f2d3f] text-white border-[#9f2d3f] hover:bg-[#842433]' : 'nb-btn-primary'}
          >
            {confirmState.confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
