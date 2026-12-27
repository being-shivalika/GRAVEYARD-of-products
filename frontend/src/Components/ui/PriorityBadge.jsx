import { getPriorityStyle } from '../../types/constants';

export default function PriorityBadge({ priority = 'Medium', className = '' }) {
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-[5px] border text-[11.5px] font-medium whitespace-nowrap ${getPriorityStyle(priority)} ${className}`}
    >
      {priority}
    </span>
  );
}
