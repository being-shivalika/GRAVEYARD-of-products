import { getToneClass, TONE_BADGE_CLASSES, normalizeTone } from '../../utils/pastelTokens';

export default function PageHeader({
  icon: Icon,
  title,
  count,
  subtitle,
  actions,
  countTone = 'lavender',
}) {
  const normalized = normalizeTone(countTone);
  const toneClass = getToneClass(normalized);
  const badgeStyle = TONE_BADGE_CLASSES[normalized] || TONE_BADGE_CLASSES.lavender;

  return (
    <header className="flex flex-wrap items-end justify-between gap-4 pb-5 border-b border-[var(--border-default)]">
      <div className="min-w-0 space-y-1.5">
        <div className="flex items-center gap-3">
          {Icon && (
            <span className={`${toneClass} nb-icon-chip w-9 h-9 rounded-[10px]`}>
              <Icon className="w-[18px] h-[18px]" />
            </span>
          )}
          <h1 className="text-[26px] sm:text-[28px] font-semibold text-[var(--ink-primary)] tracking-[-0.025em] leading-[1.15] truncate">
            {title}
          </h1>
          {count !== undefined && (
            <span className={`px-2 py-0.5 rounded-[6px] font-mono text-[11.5px] font-semibold tabular-nums shrink-0 ${badgeStyle}`}>
              {count}
            </span>
          )}
        </div>
        {subtitle && (
          <p className="text-[14px] sm:text-[14.5px] text-[var(--ink-muted)] leading-normal">
            {subtitle}
          </p>
        )}
      </div>
      {actions && <div className="flex items-center gap-2 flex-wrap">{actions}</div>}
    </header>
  );
}
