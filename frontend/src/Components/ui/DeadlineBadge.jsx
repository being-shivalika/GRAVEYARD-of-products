import { daysUntil, formatDate } from '../../types/constants';
import { IconClock } from './Icons';

export default function DeadlineBadge({ date, compact = false }) {
  const days = daysUntil(date);
  if (days === null) return null;

  let tone = 'text-[#4D401E] bg-[#F9F3DE] border-[#DECB86]';
  let text = `${days}d left`;

  if (days < 0) {
    tone = 'text-[#562C37] bg-[#EBCFD7] border-[#DAB4C0]';
    text = `${Math.abs(days)}d overdue`;
  } else if (days === 0) {
    tone = 'text-[#562C37] bg-[#EBCFD7] border-[#DAB4C0]';
    text = 'Due today';
  } else if (days <= 14) {
    tone = 'text-[#252525] bg-[#F2E4AE] border-[#DECB86]';
    text = `${days}d left`;
  }

  return (
    <span
      title={formatDate(date)}
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-[6px] border text-[11.5px] font-medium whitespace-nowrap tabular-nums ${tone}`}
    >
      <IconClock className="w-3 h-3 opacity-85" />
      {compact ? text : `${text} · ${formatDate(date)}`}
    </span>
  );
}
