import { useArchive } from '../../data/archiveStore';

export default function ToastContainer() {
  const { toasts } = useArchive();
  if (!toasts.length) return null;

  return (
    <div className="fixed bottom-20 lg:bottom-5 right-4 left-4 sm:left-auto z-[80] flex flex-col items-stretch sm:items-end gap-2 pointer-events-none">
      {toasts.map((t) => {
        const tone =
          t.tone === 'success'
            ? 'bg-[#e7efe4] text-[#3d5238] border-[#d3e0ce]'
            : t.tone === 'error'
            ? 'bg-[#f2e4e7] text-[#6b3b45] border-[#e2c9cf]'
            : 'bg-white text-[#252525] border-[#e0dcd3]';
        return (
          <div key={t.id} className={`px-4 py-2.5 rounded-[14px] border shadow-[0_4px_14px_rgba(37,37,37,0.08)] text-[13px] font-medium animate-fade-in ${tone}`}>
            {t.message}
          </div>
        );
      })}
    </div>
  );
}
