import { daysUntil, formatDate } from '../../types/constants';
import { IconClock } from './Icons';

export default function DeadlineBadge({ date, compact = false }) {
  const days = daysUntil(date);
  if (days === null) return null;

  let tone = 'text-[#5c5c56] bg-[#f4f4f1] border-[#e5e5e0]';
  let text = `${days}d left`;

  if (days < 0) {
    tone = 'text-[#9f1239] bg-[#fff1f2] border-[#fecdd3]';
    text = `${Math.abs(days)}d overdue`;
  } else if (days === 0) {
    tone = 'text-[#9a3412] bg-[#fff7ed] border-[#fed7aa]';
    text = 'Due today';
  } else if (days <= 5) {
    tone = 'text-[#92400e] bg-[#fffbeb] border-[#fde68a]';
    text = `${days}d left`;
  } else if (days <= 14) {
    tone = 'text-[#854d0e] bg-[#fefce8] border-[#fef08a]';
    text = `${days}d left`;
  }

  return (
    <span
      title={formatDate(date)}
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border font-mono text-[10px] whitespace-nowrap ${tone}`}
    >
      <IconClock className="w-2.5 h-2.5 opacity-80" />
      {compact ? text : `${text} · ${formatDate(date)}`}
    </span>
  );
}
