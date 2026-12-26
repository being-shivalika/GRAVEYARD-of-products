import { useArchive } from '../../data/archiveStore';

export default function ToastContainer() {
  const { toasts } = useArchive();
  if (!toasts.length) return null;

  return (
    <div className="fixed bottom-4 right-4 z-[80] flex flex-col gap-2 pointer-events-none">
      {toasts.map((t) => {
        const tone =
          t.tone === 'success'
            ? 'border-[#bbf7d0] bg-[#f0fdf4] text-[#166534]'
            : t.tone === 'error'
            ? 'border-[#fecdd3] bg-[#fff1f2] text-[#9f1239]'
            : 'border-[#e4e4de] bg-white text-[#1c1c1a]';
        return (
          <div key={t.id} className={`px-3.5 py-2 rounded-md border shadow-md text-xs font-medium animate-fade-in ${tone}`}>
            {t.message}
          </div>
        );
      })}
    </div>
  );
}
