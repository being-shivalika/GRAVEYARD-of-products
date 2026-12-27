import { getPriorityStyle } from '../../types/constants';

export default function PriorityBadge({ priority = 'Medium', className = '' }) {
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-medium whitespace-nowrap ${getPriorityStyle(priority)} ${className}`}
    >
      {priority}
    </span>
  );
}
