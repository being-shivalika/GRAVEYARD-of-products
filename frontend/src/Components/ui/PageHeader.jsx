import { getToneClass, TONE_BADGE_CLASSES, normalizeTone } from '../../utils/pastelTokens';
import CharacterSprite from '../world/CharacterSprite';

export default function PageHeader({
  icon: Icon,
  title,
  count,
  subtitle,
  actions,
  countTone = 'lavender',
  character,
  characterAnimation = 'float',
  eyebrow,
}) {
  const normalized = normalizeTone(countTone);
  const toneClass = getToneClass(normalized);
  const badgeStyle = TONE_BADGE_CLASSES[normalized] || TONE_BADGE_CLASSES.neutral;

  return (
    <header className="relative flex flex-wrap items-end justify-between gap-4 pb-6 pt-2 border-b border-[var(--border-default)] overflow-visible">
      <div className="relative z-10 min-w-0 flex items-center gap-4 max-w-2xl">
        {character ? (
          <div className="hidden sm:flex shrink-0 w-16 h-16 items-center justify-center">
            <CharacterSprite
              name={character}
              className="w-16 h-16"
              animation={characterAnimation}
              priority
            />
          </div>
        ) : Icon ? (
          <span className={`${toneClass} nb-icon-chip w-10 h-10 rounded-[10px] shrink-0`}>
            <Icon className="w-[18px] h-[18px]" />
          </span>
        ) : null}

        <div className="min-w-0 space-y-1">
          {(eyebrow || (character && Icon)) && (
            <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--ink-faint)]">
              {/* Avoid duplicating the icon when the same Icon is already rendered inside the header chip */}
              {character && Icon && <Icon className="w-3.5 h-3.5 shrink-0" />}
              <span>{eyebrow || 'Workspace'}</span>
            </div>
          )}
          <div className="flex flex-wrap items-baseline gap-2.5">
            <h1 className="font-display text-[28px] sm:text-[34px] font-semibold text-[var(--ink-primary)] tracking-[-0.03em] leading-[1.08]">
              {title}
            </h1>
          {count !== undefined && (
            <span className={`px-2.5 py-0.5 rounded-[6px] font-mono text-[11px] font-semibold tabular-nums shrink-0 ${badgeStyle}`}>
              {count}
            </span>
          )}
          </div>
          {subtitle && (
            <p className="text-[14px] text-[var(--ink-secondary)] leading-relaxed max-w-xl">
              {subtitle}
            </p>
          )}
        </div>
      </div>

      {actions && (
        <div className="relative z-10 flex items-center gap-2 flex-wrap">
          {actions}
        </div>
      )}
    </header>
  );
}
