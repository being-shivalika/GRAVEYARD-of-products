import { IconPlus } from './Icons';
import { getToneClass, getButtonClass } from '../../utils/pastelTokens';

export default function EmptyState({
  title = 'No records yet',
  message = 'Add a record or adjust your filters.',
  actionLabel,
  onAction,
  icon,
  tone = 'lavender',
  actionTone,
}) {
  const toneClass = getToneClass(tone);
  const btnClass = getButtonClass(actionTone || tone);

  return (
    <div className={`ed-card ${toneClass} flex flex-col items-center justify-center py-14 px-6 text-center`}>
      {icon && (
        <div className="nb-icon-chip w-11 h-11 rounded-[10px] mb-3.5">
          {icon}
        </div>
      )}
      <h3 className="text-[16px] font-semibold text-[var(--ink-primary)] mb-1">{title}</h3>
      <p className="text-[14px] text-[var(--ink-muted)] max-w-sm leading-relaxed mb-5">{message}</p>
      {actionLabel && onAction && (
        <button type="button" onClick={onAction} className={btnClass}>
          <IconPlus className="w-3.5 h-3.5" />
          {actionLabel}
        </button>
      )}
    </div>
  );
}
