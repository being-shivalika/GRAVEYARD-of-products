import { useArchive } from '../../data/archiveStore';

export default function ToastContainer() {
  const { toasts } = useArchive();
  if (!toasts.length) return null;

  return (
    <div className="fixed bottom-20 lg:bottom-5 right-4 left-4 sm:left-auto z-[80] flex flex-col items-stretch sm:items-end gap-2 pointer-events-none">
      {toasts.map((t) => {
        const tone =
          t.tone === 'success'
            ? 'bg-[#ECF0E9] text-[#364430] border-[#C6D1BF]'
            : t.tone === 'error'
            ? 'bg-[#F8EFEF] text-[#7B2F2F] border-[#E3C4C4]'
            : 'bg-white text-[#242424] border-[#E8E7E3]';
        return (
          <div key={t.id} className={`px-4 py-2.5 rounded-[9px] border shadow-[var(--shadow-popover)] text-[13px] font-medium animate-fade-in ${tone}`}>
            {t.message}
          </div>
        );
      })}
    </div>
  );
}
