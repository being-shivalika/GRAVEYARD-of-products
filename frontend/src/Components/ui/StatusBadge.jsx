import { getStatusStyle } from '../../types/constants';

export default function StatusBadge({ status, label, className = '' }) {
  const style = getStatusStyle(status);
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[5px] border text-[11.5px] font-medium whitespace-nowrap ${style} ${className}`}
    >
      <span className="w-1.5 h-1.5 rounded-full bg-current opacity-85" />
      {label || status}
    </span>
  );
}
