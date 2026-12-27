import { daysUntil, formatDate } from '../../types/constants';
import { IconClock } from './Icons';

export default function DeadlineBadge({ date, compact = false }) {
  const days = daysUntil(date);
  if (days === null) return null;

  let tone = 'text-[#5a5853] bg-[#f4f2ec]';
  let text = `${days}d left`;

  if (days < 0) {
    tone = 'text-[#6b3b45] bg-[#f2e4e7]';
    text = `${Math.abs(days)}d overdue`;
  } else if (days === 0) {
    tone = 'text-[#664830] bg-[#f5e8dd]';
    text = 'Due today';
  } else if (days <= 5) {
    tone = 'text-[#5f5230] bg-[#f6efd9]';
    text = `${days}d left`;
  } else if (days <= 14) {
    tone = 'text-[#5f5230] bg-[#f6efd9]/80';
    text = `${days}d left`;
  }

  return (
    <span
      title={formatDate(date)}
      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-medium whitespace-nowrap ${tone}`}
    >
      <IconClock className="w-3 h-3 opacity-80" />
      {compact ? text : `${text} · ${formatDate(date)}`}
    </span>
  );
}
