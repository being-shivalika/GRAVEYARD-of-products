import { IconPlus } from './Icons';

export default function EmptyState({
  title = 'No records yet',
  message = 'Add a record or adjust your filters.',
  actionLabel,
  onAction,
  icon,
  tone = 'lavender',
}) {
  const toneMap = {
    lavender: 'bg-[var(--pastel-lavender)] text-[var(--pastel-lavender-ink)]',
    blue: 'bg-[var(--pastel-blue)] text-[var(--pastel-blue-ink)]',
    butter: 'bg-[var(--pastel-butter)] text-[var(--pastel-butter-ink)]',
    sage: 'bg-[var(--pastel-sage)] text-[var(--pastel-sage-ink)]',
    rose: 'bg-[var(--pastel-rose)] text-[var(--pastel-rose-ink)]',
    peach: 'bg-[var(--pastel-peach)] text-[var(--pastel-peach-ink)]',
  };

  return (
    <div className="ed-card flex flex-col items-center justify-center py-12 px-6 text-center">
      {icon && (
        <div className={`w-12 h-12 rounded-2xl flex items-center justify-center mb-3.5 ${toneMap[tone] || toneMap.lavender}`}>
          {icon}
        </div>
      )}
      <h3 className="text-[17px] font-semibold text-[var(--ink-primary)] mb-1">{title}</h3>
      <p className="text-[14px] text-[var(--ink-secondary)] max-w-sm leading-relaxed mb-5">{message}</p>
      {actionLabel && onAction && (
        <button type="button" onClick={onAction} className="nb-btn-primary">
          <IconPlus className="w-3.5 h-3.5" />
          {actionLabel}
        </button>
      )}
    </div>
  );
}
