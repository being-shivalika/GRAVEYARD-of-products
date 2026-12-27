import { useArchive } from '../../data/archiveStore';

export default function ToastContainer() {
  const { toasts } = useArchive();
  if (!toasts.length) return null;

  return (
    <div className="fixed bottom-20 lg:bottom-5 right-4 left-4 sm:left-auto z-[80] flex flex-col items-stretch sm:items-end gap-2 pointer-events-none">
      {toasts.map((t) => {
        const tone =
          t.tone === 'success'
            ? 'bg-[#EDF4EB] text-[#252525] border-[#B4CFB0]'
            : t.tone === 'error'
            ? 'bg-[#F6EBEE] text-[#562C37] border-[#DAB4C0]'
            : 'bg-[#F0EAF9] text-[#252525] border-[#C5AEE5]';
        return (
          <div key={t.id} className={`px-3.5 py-2 rounded-[9px] border shadow-[var(--shadow-popover)] text-[13px] font-medium animate-fade-in ${tone}`}>
            {t.message}
          </div>
        );
      })}
    </div>
  );
}
