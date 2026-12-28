import { IconPlus } from './Icons';
import { getButtonClass } from '../../utils/pastelTokens';
import CharacterSprite from '../world/CharacterSprite';

export default function EmptyState({
  title = 'Nothing here yet.',
  message = 'Add an entry or adjust your filters.',
  actionLabel,
  onAction,
  actionIcon: ActionIcon = IconPlus,
  icon,
  character = 'sleeping',
  actionTone = 'primary',
}) {
  const btnClass = getButtonClass(actionTone);

  return (
    <div className="ed-card flex flex-col items-center justify-center py-14 px-6 sm:px-8 text-center bg-white border border-[var(--border-default)]">
      {character ? (
        <CharacterSprite
          name={character}
          className="w-24 h-24 sm:w-28 sm:h-28 mb-4"
          animation="float-slow"
        />
      ) : icon ? (
        <div className="nb-icon-chip w-11 h-11 rounded-[10px] mb-3.5">
          {icon}
        </div>
      ) : null}
      <h3 className="font-display text-[20px] sm:text-[22px] font-semibold text-[var(--ink-primary)] tracking-[-0.02em] mb-1.5">
        {title}
      </h3>
      <p className="text-[14px] text-[var(--ink-secondary)] max-w-md leading-relaxed mb-5">
        {message}
      </p>
      {actionLabel && onAction && (
        <button type="button" onClick={onAction} className={btnClass}>
          {ActionIcon && <ActionIcon className="w-3.5 h-3.5 shrink-0" />}
          <span>{actionLabel}</span>
        </button>
      )}
    </div>
  );
}
