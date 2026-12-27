export default function PageHeader({ icon: Icon, title, count, subtitle, actions, countTone = 'lavender' }) {
  const toneMap = {
    lavender: 'bg-[var(--pastel-lavender)] text-[var(--pastel-lavender-ink)]',
    blue: 'bg-[var(--pastel-blue)] text-[var(--pastel-blue-ink)]',
    butter: 'bg-[var(--pastel-butter)] text-[var(--pastel-butter-ink)]',
    sage: 'bg-[var(--pastel-sage)] text-[var(--pastel-sage-ink)]',
    rose: 'bg-[var(--pastel-rose)] text-[var(--pastel-rose-ink)]',
    peach: 'bg-[var(--pastel-peach)] text-[var(--pastel-peach-ink)]',
  };

  return (
    <header className="flex flex-wrap items-end justify-between gap-3 sm:gap-4">
      <div className="min-w-0 space-y-1">
        <div className="flex items-center gap-2.5">
          {Icon && (
            <span className={`w-8 h-8 rounded-[10px] flex items-center justify-center shrink-0 ${toneMap[countTone] || toneMap.lavender}`}>
              <Icon className="w-4 h-4" />
            </span>
          )}
          <h1 className="text-[24px] sm:text-[28px] font-bold text-[var(--ink-primary)] tracking-[-0.025em] leading-tight truncate">
            {title}
          </h1>
          {count !== undefined && (
            <span className={`px-2 py-0.5 rounded-full font-mono text-[12px] font-medium shrink-0 ${toneMap[countTone] || toneMap.lavender}`}>
              {count}
            </span>
          )}
        </div>
        {subtitle && (
          <p className="text-[14px] sm:text-[15px] text-[var(--ink-secondary)] leading-snug">
            {subtitle}
          </p>
        )}
      </div>
      {actions && <div className="flex items-center gap-2 flex-wrap">{actions}</div>}
    </header>
  );
}
