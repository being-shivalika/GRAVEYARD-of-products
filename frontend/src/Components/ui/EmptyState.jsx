import { IconPlus } from './Icons';

export default function EmptyState({ title = 'No records yet', message = 'Add a record or adjust your filters.', actionLabel, onAction, icon }) {
  return (
    <div className="flex flex-col items-center justify-center py-14 px-6 text-center border border-dashed border-[#deded8] rounded-lg bg-[#fafaf8]">
      {icon && <div className="mb-3 text-[#9b9b93]">{icon}</div>}
      <h3 className="text-sm font-medium text-[#2c2c28] mb-1">{title}</h3>
      <p className="text-xs text-[#787870] max-w-sm leading-relaxed mb-4">{message}</p>
      {actionLabel && onAction && (
        <button type="button" onClick={onAction} className="nb-btn-primary">
          <IconPlus className="w-3.5 h-3.5" />
          {actionLabel}
        </button>
      )}
    </div>
  );
}
