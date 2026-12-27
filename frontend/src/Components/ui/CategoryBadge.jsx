export default function CategoryBadge({ children, tone = 'neutral', className = '' }) {
  const toneMap = {
    lavender: 'bg-[var(--pastel-lavender)] text-[var(--pastel-lavender-ink)]',
    blue: 'bg-[var(--pastel-blue)] text-[var(--pastel-blue-ink)]',
    butter: 'bg-[var(--pastel-butter)] text-[var(--pastel-butter-ink)]',
    sage: 'bg-[var(--pastel-sage)] text-[var(--pastel-sage-ink)]',
    rose: 'bg-[var(--pastel-rose)] text-[var(--pastel-rose-ink)]',
    peach: 'bg-[var(--pastel-peach)] text-[var(--pastel-peach-ink)]',
    neutral: 'bg-[var(--bg-subtle)] text-[var(--ink-secondary)]',
    surface: 'bg-[var(--bg-surface)]/80 text-[var(--ink-secondary)]',
  };
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-medium whitespace-nowrap ${
        toneMap[tone] || toneMap.neutral
      } ${className}`}
    >
      {children}
    </span>
  );
}
