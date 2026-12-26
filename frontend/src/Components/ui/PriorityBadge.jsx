import { getPriorityStyle } from '../../types/constants';

export default function PriorityBadge({ priority = 'Medium', className = '' }) {
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded border font-mono text-[10px] uppercase tracking-wider whitespace-nowrap ${getPriorityStyle(priority)} ${className}`}
    >
      {priority}
    </span>
  );
}
